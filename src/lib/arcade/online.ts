import { MAX_REPLAY, isFighter, packPads } from './replay.ts';
import { readPacket, type Packet } from './rollback.ts';
import type { FighterId } from './rules.ts';

/** Connects two browsers directly: a fast channel for buttons and a careful one for messages. */

const POLL_MS = 1200;
const GATHER_MS = 2500;
const CONNECT_MS = 20_000;
const VERDICT_TRIES = 8;
const ICE_SERVERS = [{ urls: 'stun:stun.cloudflare.com:3478' }];
/** Raise this whenever the fight rules change, so old and new versions never play each other. */
const VERSION = 1;

export type Note =
	{ kind: 'hello'; version: number; fighter: FighterId } | { kind: 'again'; match: number };

export type OnlineProblem = 'missing' | 'full' | 'blocked' | 'left' | 'version' | 'server';

interface Handlers {
	onInvite: (link: string) => void;
	onOpen: (me: 0 | 1) => void;
	onHello: (fighter: FighterId) => void;
	onAgain: (match: number) => void;
	onPacket: (packet: Packet) => void;
	/** The server replayed the match. Winner is null if the two players' recordings differ. */
	onVerdict: (match: number, winner: number | null) => void;
	onProblem: (problem: OnlineProblem) => void;
}

function readJson(text: unknown): unknown {
	try {
		return typeof text === 'string' ? JSON.parse(text) : null;
	} catch {
		return null;
	}
}

const field = (value: unknown, name: string): unknown =>
	typeof value === 'object' && value !== null
		? (value as Record<string, unknown>)[name]
		: undefined;

export function goOnline(join: string | null, fighter: FighterId, on: Handlers) {
	const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });
	const notes = peer.createDataChannel('notes', { negotiated: true, id: 0 });
	const buttons = peer.createDataChannel('buttons', {
		negotiated: true,
		id: 1,
		ordered: false,
		maxRetransmits: 0
	});
	const stop = new AbortController();
	let opened = false;
	let seat = { code: '', key: '' };

	function close(): void {
		if (stop.signal.aborted) return;
		stop.abort();
		peer.close();
	}

	function fail(problem: OnlineProblem): void {
		if (stop.signal.aborted) return;
		close();
		on.onProblem(problem);
	}

	function tell(note: Note): void {
		if (notes.readyState === 'open') notes.send(JSON.stringify(note));
	}

	/** Browsers freeze hidden tabs, so say hello (which starts the fight) only once on screen. */
	function greet(): void {
		if (!document.hidden) tell({ kind: 'hello', version: VERSION, fighter });
		else {
			document.addEventListener('visibilitychange', greet, { once: true, signal: stop.signal });
		}
	}

	notes.onopen = () => {
		opened = true;
		on.onOpen(join === null ? 0 : 1);
		greet();
	};
	notes.onclose = () => {
		fail('left');
	};
	notes.onmessage = (event: MessageEvent<unknown>) => {
		const note = readJson(event.data);
		const kind = field(note, 'kind');
		if (kind === 'hello') {
			const theirs = field(note, 'fighter');
			if (field(note, 'version') !== VERSION || !isFighter(theirs)) fail('version');
			else on.onHello(theirs);
		} else if (kind === 'again') {
			const match = field(note, 'match');
			if (typeof match === 'number') on.onAgain(match);
		}
	};
	buttons.onmessage = (event: MessageEvent<unknown>) => {
		const packet = readPacket(readJson(event.data));
		if (packet) on.onPacket(packet);
	};
	peer.onconnectionstatechange = () => {
		if (peer.connectionState === 'failed') fail(opened ? 'left' : 'blocked');
	};

	async function ask(path: string, init: RequestInit = {}): Promise<[number, unknown]> {
		const response = await fetch(`/play/rooms${path}`, { ...init, signal: stop.signal });
		return [response.status, await response.json().catch(() => null)];
	}

	const post = (body: unknown, key = ''): RequestInit => ({
		method: 'POST',
		headers: { 'content-type': 'application/json', 'x-room-key': key },
		body: JSON.stringify(body)
	});

	const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

	/** Waits for the browser to list its addresses, so one message each way is enough. */
	async function describe(): Promise<string> {
		const gathered = new Promise<void>((done) => {
			peer.addEventListener('icegatheringstatechange', () => {
				if (peer.iceGatheringState === 'complete') done();
			});
		});
		await peer.setLocalDescription();
		await Promise.race([gathered, pause(GATHER_MS)]);
		return peer.localDescription?.sdp ?? '';
	}

	/** Checks the room until the other side has left something there. */
	async function collect(code: string, name: 'offer' | 'answer', key = ''): Promise<string | null> {
		const until = name === 'answer' ? Date.now() + CONNECT_MS : Infinity;
		while (!stop.signal.aborted) {
			const [status, room] = await ask(`/${code}`, { headers: { 'x-room-key': key } });
			if (status === 404) {
				fail('missing');
				return null;
			}
			const found = field(room, name);
			if (typeof found === 'string') return found;
			if (Date.now() > until) {
				fail('missing');
				return null;
			}
			await pause(POLL_MS);
		}
		return null;
	}

	async function host(): Promise<void> {
		const [, room] = await ask('', post({}));
		const code = field(room, 'code');
		const key = field(room, 'key');
		if (typeof code !== 'string' || typeof key !== 'string') {
			fail('server');
			return;
		}
		seat = { code, key };
		on.onInvite(`${location.origin}/play?join=${code}`);
		const offer = await collect(code, 'offer', key);
		if (offer === null) return;
		await peer.setRemoteDescription({ type: 'offer', sdp: offer });
		await ask(`/${code}`, post({ answer: await describe() }, key));
	}

	async function visit(code: string): Promise<void> {
		const [status, room] = await ask(`/${code}`, post({ offer: await describe() }));
		if (status !== 200) {
			fail(status === 409 ? 'full' : status === 404 ? 'missing' : 'server');
			return;
		}
		const key = field(room, 'key');
		if (typeof key === 'string') seat = { code, key };
		const answer = await collect(code, 'answer');
		if (answer !== null) await peer.setRemoteDescription({ type: 'answer', sdp: answer });
	}

	async function report(
		match: number,
		fighters: [FighterId, FighterId],
		pads: [number[], number[]]
	): Promise<void> {
		if (pads[0].length > MAX_REPLAY) return;
		const path = `/${seat.code}/result`;
		const body = { match, fighters, pads: pads.map(packPads) };
		let [status, verdict] = await ask(path, post(body, seat.key));
		for (let tries = 0; status === 200 && tries < VERDICT_TRIES; tries++) {
			const winner = field(verdict, 'winner');
			if (field(verdict, 'state') !== 'waiting') {
				on.onVerdict(match, typeof winner === 'number' ? winner : null);
				return;
			}
			await pause(POLL_MS);
			[status, verdict] = await ask(`${path}?match=${match}`, {
				headers: { 'x-room-key': seat.key }
			});
		}
	}

	(async () => {
		await (join === null ? host() : visit(join));
		await pause(CONNECT_MS);
		if (notes.readyState !== 'open') fail('blocked');
	})().catch(() => {
		fail('server');
	});

	return {
		send(packet: Packet): void {
			// Old buttons are repeated in the next packet, so never queue behind a slow link.
			if (buttons.readyState === 'open' && buttons.bufferedAmount < 20_000) {
				buttons.send(JSON.stringify(packet));
			}
		},
		/** Sends the finished match to be checked. The game carries on if that fails. */
		report(match: number, fighters: [FighterId, FighterId], pads: [number[], number[]]): void {
			report(match, fighters, pads).catch(() => undefined);
		},
		again(match: number): void {
			tell({ kind: 'again', match });
		},
		close
	};
}

export type Online = ReturnType<typeof goOnline>;
