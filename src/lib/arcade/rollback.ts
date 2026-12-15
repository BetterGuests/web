import { copyFight, emptyPad, stepFight, type Fight, type FightEvent, type Pad } from './rules.ts';

export const MAX_GUESS = 8;
const INPUT_DELAY = 2;
const CHECK_EVERY = 30;
const PACE_EVERY = 10;
const MAX_PADS = 240;

const KEYS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'special'] as const;
const ALL_KEYS = 2 ** KEYS.length - 1;

export function packPad(pad: Pad): number {
	return KEYS.reduce((bits, key, i) => (pad[key] ? bits | (1 << i) : bits), 0);
}

export function unpackPad(bits: number): Pad {
	const pad = emptyPad();
	KEYS.forEach((key, i) => {
		pad[key] = (bits & (1 << i)) !== 0;
	});
	return pad;
}

export interface Packet {
	match: number;
	from: number;
	pads: number[];
	got: number;
	tick: number;
	lead: number;
	check: [tick: number, print: number];
}

const isCount = (value: unknown): value is number =>
	typeof value === 'number' && Number.isSafeInteger(value) && value >= -1;

export function readPacket(value: unknown): Packet | null {
	if (typeof value !== 'object' || value === null) return null;
	const { match, from, pads, got, tick, lead, check } = value as Record<string, unknown>;
	if (!isCount(match) || !isCount(from) || !isCount(got) || !isCount(tick)) return null;
	if (typeof lead !== 'number' || !Number.isFinite(lead)) return null;
	if (!Array.isArray(pads) || pads.length > MAX_PADS) return null;
	if (!pads.every((pad): pad is number => isCount(pad) && pad >= 0 && pad <= ALL_KEYS)) return null;
	if (!Array.isArray(check) || check.length !== 2) return null;
	const [at, print] = check as unknown[];
	if (!isCount(at) || !isCount(print)) return null;
	return { match, from, pads, got, tick, lead, check: [at, print] };
}

export function fingerprint(fight: Fight): number {
	let hash = 2166136261;
	const add = (value: number) => {
		hash = Math.imul(hash ^ Math.round(value * 1000), 16777619) >>> 0;
	};
	for (const f of fight.fighters) {
		for (const value of [
			f.x,
			f.y,
			f.vx,
			f.vy,
			f.damage,
			f.lives,
			f.stun,
			f.moveTick,
			f.guard,
			f.powered,
			f.holding,
			f.heldBy,
			f.held,
			f.chain
		]) {
			add(value);
		}
	}
	add(fight.orbWait);
	if (fight.orb) {
		add(fight.orb.x);
		add(fight.orb.hits);
	}
	for (const shot of fight.shots) {
		add(shot.x);
		add(shot.y);
	}
	return hash;
}

export function createRollback(options: {
	fight: Fight;
	match: number;
	me: 0 | 1;
	send: (packet: Packet) => void;
}) {
	let fight = options.fight;
	let tick = 0;
	const mine: number[] = Array<number>(INPUT_DELAY).fill(0);
	const theirs: number[] = Array<number>(INPUT_DELAY).fill(0);
	const saved = new Map<number, Fight>();
	const guessed = new Map<number, number>();
	const shown = new Map<number, Set<string>>();
	let wrongFrom = Infinity;
	let friendGot = INPUT_DELAY - 1;
	let friendTick = 0;
	let friendLead = 0;
	let lastPace = 0;
	let check: [number, number] = [-1, 0];
	const prints = new Map<number, number>();
	let broken = false;
	let rewinds = 0;
	let length: number | null = null;
	let nudges: readonly { x: number; y: number }[] = [];

	const lastReal = () => theirs.length - 1;

	function run(at: number): FightEvent[] {
		saved.set(at, copyFight(fight));
		const other = theirs[at] ?? theirs[theirs.length - 1] ?? 0;
		guessed.set(at, other);
		const own = unpackPad(mine[at] ?? 0);
		stepFight(fight, options.me === 0 ? [own, unpackPad(other)] : [unpackPad(other), own]);
		const seen = shown.get(at) ?? new Set<string>();
		shown.set(at, seen);
		return fight.events.filter((event) => {
			const name = `${event.kind}${'target' in event ? event.target : Math.round(event.x / 24)}`;
			if (seen.has(name)) return false;
			seen.add(name);
			return true;
		});
	}

	function rewind(): FightEvent[] {
		if (wrongFrom >= tick) {
			wrongFrom = Infinity;
			return [];
		}
		const start = saved.get(wrongFrom);
		const from = wrongFrom;
		wrongFrom = Infinity;
		if (!start) {
			broken = true;
			return [];
		}
		rewinds++;
		const before = fight.fighters;
		fight = copyFight(start);
		const events: FightEvent[] = [];
		for (let at = from; at < tick; at++) events.push(...run(at));
		nudges = fight.fighters.map((f, i) => ({
			x: (before[i]?.x ?? f.x) - f.x,
			y: (before[i]?.y ?? f.y) - f.y
		}));
		return events;
	}

	const settledTick = () => Math.min(tick, lastReal() + 1);

	function tidy(): void {
		const settled = settledTick();
		for (const at of saved.keys()) {
			if (at >= settled) continue;
			if (length === null && saved.get(at)?.winner != null) length = at;
			if (at % CHECK_EVERY === 0 && at > check[0]) {
				const state = saved.get(at);
				if (state) {
					check = [at, fingerprint(state)];
					prints.set(at, check[1]);
					prints.delete(at - CHECK_EVERY * 20);
				}
			}
			saved.delete(at);
			guessed.delete(at);
			shown.delete(at);
		}
	}

	function send(): void {
		const from = friendGot + 1;
		options.send({
			match: options.match,
			from,
			pads: mine.slice(from, from + MAX_PADS),
			got: lastReal(),
			tick,
			lead: tick - friendTick,
			check
		});
	}

	return {
		advance(pad: Pad): { events: FightEvent[]; waiting: boolean; ran: boolean } {
			nudges = [];
			const events = rewind();
			tidy();
			const tooFar = tick - lastReal() > MAX_GUESS;
			const ahead = (tick - friendTick - friendLead) / 2;
			const pace = ahead >= 1.5 && tick - lastPace >= PACE_EVERY;
			if (pace) lastPace = tick;
			const ran = !tooFar && !pace && !broken;
			if (ran) {
				mine[tick + INPUT_DELAY] = packPad(pad);
				events.push(...run(tick));
				tick++;
			}
			send();
			return { events, waiting: tooFar, ran };
		},
		receive(packet: Packet): void {
			if (packet.match !== options.match || packet.from > theirs.length) return;
			packet.pads.forEach((pad, i) => {
				const at = packet.from + i;
				if (at !== theirs.length || at > tick + MAX_PADS) return;
				theirs.push(pad);
				if (at < tick && guessed.get(at) !== pad) wrongFrom = Math.min(wrongFrom, at);
			});
			friendGot = Math.min(mine.length - 1, Math.max(friendGot, packet.got));
			if (packet.tick >= friendTick) {
				friendTick = packet.tick;
				friendLead = packet.lead;
			}
			const print = prints.get(packet.check[0]);
			if (print !== undefined && print !== packet.check[1]) broken = true;
		},
		get fight(): Fight {
			return fight;
		},
		get winner(): number | null {
			if (wrongFrom !== Infinity) return null;
			return (settledTick() === tick ? fight : saved.get(settledTick()))?.winner ?? null;
		},
		get nudges(): readonly { x: number; y: number }[] {
			return nudges;
		},
		get recording(): [number[], number[]] | null {
			if (length === null) return null;
			const own = mine.slice(0, length);
			const other = theirs.slice(0, length);
			return options.me === 0 ? [own, other] : [other, own];
		},
		get broken(): boolean {
			return broken;
		},
		get rewinds(): number {
			return rewinds;
		}
	};
}

export type Rollback = ReturnType<typeof createRollback>;
