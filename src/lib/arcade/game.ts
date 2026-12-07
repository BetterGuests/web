import { LOOKS } from './art.ts';
import { createCpu } from './cpu.ts';
import { goOnline, type Online, type OnlineProblem } from './online.ts';
import { ORIGIN_X, ORIGIN_Y, SIZE, drawPuppet, pictureCanvas } from './puppet.ts';
import { createRollback, type Rollback } from './rollback.ts';
import {
	EDGE,
	LIVES,
	ORB_RADIUS,
	STATS,
	emptyPad,
	newBossFight,
	newFight,
	stepFight,
	type Fight,
	type FightEvent,
	type FighterId,
	type Pad
} from './rules.ts';
import { createScene, type Scene } from './scene.ts';
import { createSound } from './sound.ts';
import { loadFont, write, type TextStyle } from './text.ts';
import { STILL_FRAME, drawTrailer } from './trailer.ts';

export type Screen = 'title' | 'pick' | 'bots' | 'lobby' | 'ready' | 'fight' | 'paused' | 'over';

/** How the fight is played: against bots, two people on one keyboard, or a friend online. */
type Mode = 'solo' | 'duo' | 'online';

const CAST: readonly FighterId[] = [
	'otter',
	'beaver',
	'raccoon',
	'flamingo',
	'bear',
	'frog',
	'goose',
	'moose'
];
const isFighter = (value: unknown): value is FighterId => CAST.some((id) => id === value);
const BLURBS: Readonly<Record<FighterId, string>> = {
	otter: 'SPEEDY ALL-ROUNDER',
	beaver: 'STEADY, SWINGS A LOG',
	raccoon: 'QUICK AND SNEAKY',
	flamingo: 'FLOATY, LONG REACH',
	bear: 'LONG REACH WITH A FISH',
	frog: 'JUMPS THE HIGHEST',
	goose: 'FAST AND FURIOUS',
	moose: 'LONG REACH WITH A SIGN'
};
const PROBLEMS: Readonly<Record<OnlineProblem, readonly [string, string]>> = {
	missing: ['THIS INVITE HAS ENDED.', 'ASK FOR A NEW LINK.'],
	full: ['SOMEONE ELSE ALREADY', 'USED THIS INVITE.'],
	blocked: ['YOUR NETWORKS WOULD NOT', 'CONNECT. TRY OTHER WI-FI.'],
	left: ['YOUR FRIEND LEFT', 'OR LOST CONNECTION.'],
	version: ['ONE OF YOU HAS AN OLD', 'VERSION. BOTH REFRESH.'],
	server: ['COULD NOT CONNECT.', 'TRY AGAIN IN A MINUTE.']
};
const BOT_CHOICES: Readonly<Record<'solo' | 'duo', readonly string[]>> = {
	solo: ['1 BOT AT A TIME', '2 BOTS AT ONCE', '3 BOTS AT ONCE'],
	duo: ['NO BOTS', '1 BOT', '2 BOTS']
};
const COLORS = ['#f55d0a', '#3d8bd9', '#3aa65e', '#d9a521'];
const SKILLS = [0.12, 0.3, 0.5];
const BRAWL_SKILL = 0.3;
/** The boss otter hits so hard that it has to think slowly to be beatable. */
const BOSS_SKILL = 0.15;
/** Ten seconds without a word from the friend means they are gone. */
const QUIET_TICKS = 600;
const TICK_MS = 1000 / 60;
const READY_TICKS = 100;
const ENDING_TICKS = 110;
const MUSIC_TICKS = 9;
const MIN_WIDE = 304;
const MIN_TALL = 200;

const GOLD = { color: '#fff2a8', lower: '#ffb52e' };
const WHITE = { color: '#ffffff' };
const SOFT = { color: '#d9c2ea' };
const ORANGE = { color: '#ffb066', lower: '#f55d0a' };

type Keys = Readonly<Record<string, readonly (keyof Pad)[]>>;

const SOLO_KEYS: Keys = {
	ArrowLeft: ['left'],
	ArrowRight: ['right'],
	ArrowUp: ['up', 'jump'],
	ArrowDown: ['down'],
	KeyA: ['left'],
	KeyD: ['right'],
	KeyW: ['up', 'jump'],
	KeyS: ['down'],
	Space: ['jump'],
	KeyZ: ['attack'],
	KeyX: ['special'],
	KeyJ: ['attack'],
	KeyK: ['special']
};

const DUEL_KEYS: readonly [Keys, Keys] = [
	{
		KeyA: ['left'],
		KeyD: ['right'],
		KeyW: ['up', 'jump'],
		KeyS: ['down'],
		KeyF: ['attack'],
		KeyG: ['special']
	},
	{
		ArrowLeft: ['left'],
		ArrowRight: ['right'],
		ArrowUp: ['up', 'jump'],
		ArrowDown: ['down'],
		KeyK: ['attack'],
		KeyL: ['special']
	}
];

const ACCEPT_KEYS = new Set(['Enter', 'NumpadEnter', 'Space', 'KeyZ', 'KeyF', 'KeyJ']);

const KEY = 13;
const KEY_LABELS = {
	solo: { up: '^', left: '<', down: 'v', right: '>', hit: 'Z', special: 'X' },
	first: { up: 'W', left: 'A', down: 'S', right: 'D', hit: 'F', special: 'G' },
	second: { up: '^', left: '<', down: 'v', right: '>', hit: 'K', special: 'L' }
} as const;
const KEY_ART: Readonly<Record<string, readonly string[]>> = {
	'^': ['..#..', '.###.', '#####', '..#..', '..#..'],
	v: ['..#..', '..#..', '#####', '.###.', '..#..'],
	'<': ['..#..', '.##..', '#####', '.##..', '..#..'],
	'>': ['..#..', '..##.', '#####', '..##.', '..#..'],
	A: ['.###.', '#...#', '#####', '#...#', '#...#'],
	D: ['####.', '#...#', '#...#', '#...#', '####.'],
	F: ['#####', '#....', '####.', '#....', '#....'],
	G: ['.####', '#....', '#..##', '#...#', '.####'],
	K: ['#..#.', '#.#..', '##...', '#.#..', '#..#.'],
	L: ['#....', '#....', '#....', '#....', '#####'],
	S: ['.####', '#....', '.###.', '....#', '####.'],
	W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
	X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
	Z: ['#####', '...#.', '..#..', '.#...', '#####']
};

interface Spark {
	x: number;
	y: number;
	vx: number;
	vy: number;
	life: number;
	size: number;
	color: string;
}

interface Beam {
	x: number;
	y: number;
	angle: number;
	life: number;
}

interface Region {
	x: number;
	y: number;
	w: number;
	h: number;
	act: () => void;
}

type Brain = ReturnType<typeof createCpu> | null;

function shuffled<T>(items: readonly T[]): T[] {
	return items
		.map((item) => ({ item, order: Math.random() }))
		.sort((a, b) => a.order - b.order)
		.map(({ item }) => item);
}

export interface Game {
	resize: () => void;
	/** Replaces everything held on the on-screen buttons. */
	touch: (pad: Pad) => void;
	setMuted: (muted: boolean) => void;
	destroy: () => void;
}

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('This browser cannot draw the game');
	return ctx;
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

export async function startGame(
	canvas: HTMLCanvasElement,
	options: {
		lost: boolean;
		touch: boolean;
		calm: boolean;
		/** The code from an invite link, to go straight to a friend's game. */
		join: string | null;
		onScreen: (screen: Screen) => void;
	}
): Promise<Game> {
	await loadFont();
	const ctx = context2d(canvas);

	const puppet = document.createElement('canvas');
	puppet.width = puppet.height = SIZE;
	const puppetContext = context2d(puppet);
	const puppetImage = puppetContext.createImageData(SIZE, SIZE);
	const puppetPixels = new Uint32Array(puppetImage.data.buffer);

	const tube = document.createElement('canvas');
	const tubeContext = context2d(tube);

	const heads = new Map<string, HTMLCanvasElement>();
	const shots = new Map<FighterId, HTMLCanvasElement>();
	for (const id of CAST) {
		heads.set(id, pictureCanvas(LOOKS[id].head));
		heads.set(`${id}-shadow`, pictureCanvas(LOOKS[id].head, true));
		shots.set(id, pictureCanvas(LOOKS[id].shot));
	}

	const sound = createSound();
	let scene: Scene;
	let wide = 0;
	let tall = 0;

	let screen: Screen = 'title';
	let tick = 0;
	let wait = 0;
	let mode: Mode = 'solo';
	let menuAt = 0;
	let botsAt = 0;
	const picks: [number, number] = [0, 1];
	let picking: 0 | 1 = 0;
	let round = 0;
	let ladder: FighterId[] = [];
	let fight: Fight = newFight('otter', 'raccoon');
	let brains: Brain[] = [];

	let net: Online | null = null;
	let netplay: Rollback | null = null;
	/** Which fighter is ours online. */
	let me: 0 | 1 = 0;
	let invite = '';
	let copied = false;
	let joinCode = options.join;
	let problem: OnlineProblem | null = null;
	let friend: FighterId | null = null;
	let linked = false;
	const pageTitle = document.title;
	let match = 0;
	let friendReadyFor = 0;
	let readyFor = 0;
	let quiet = 0;
	let stalled = 0;
	let ending = 0;
	let shake = 0;
	let sparks: Spark[] = [];
	let beams: Beam[] = [];
	const flash = [0, 0, 0, 0];
	const bump = [0, 0, 0, 0];
	const camera = { x: 0, y: 0 };
	let regions: Region[] = [];

	const held = new Set<string>();
	let touchPad = emptyPad();

	const castAt = (index: number): FighterId => CAST[index] ?? 'otter';
	/** The second of two matching fighters gets the shadow colours. */
	const inShadow = (index: number) =>
		fight.fighters.findIndex((f) => f.id === fight.fighters[index]?.id) !== index;
	const headOf = (index: number) => {
		const id = fight.fighters[index]?.id ?? 'otter';
		return heads.get(inShadow(index) ? `${id}-shadow` : id);
	};
	const mine = () => (mode === 'online' ? me : 0);

	function go(next: Screen): void {
		screen = next;
		wait = 0;
		options.onScreen(next);
	}

	function clearEffects(): void {
		sparks = [];
		beams = [];
		flash.fill(0);
		bump.fill(0);
		shake = 0;
		ending = 0;
	}

	/** Two computer players fight for the trailer. */
	function attract(): void {
		fight = newFight('otter', castAt(1 + Math.floor(Math.random() * (CAST.length - 1))));
		brains = [createCpu(0, 0.5), createCpu(1, 0.6)];
		clearEffects();
	}

	function hangUp(): void {
		net?.close();
		net = null;
		netplay = null;
	}

	function toTitle(): void {
		hangUp();
		joinCode = null;
		attract();
		go('title');
	}

	function toPick(next: Mode): void {
		hangUp();
		mode = next;
		picking = 0;
		sound.play('pick');
		go('pick');
	}

	function choose(index: number): void {
		picks[picking] = index;
		sound.play('pick');
		if (mode === 'duo' && picking === 0) picking = 1;
		else if (mode === 'online') toLobby();
		else go('bots');
	}

	function chooseBots(index: number): void {
		botsAt = index;
		sound.play('pick');
		round = 0;
		const rivals = CAST.filter((id) => id !== 'otter' && id !== castAt(picks[0]));
		ladder = [...shuffled(rivals).slice(0, SKILLS.length), 'otter'];
		startRound();
	}

	const onLadder = () => mode === 'solo' && botsAt === 0;
	const isBossRound = () => onLadder() && round === ladder.length - 1;

	function startRound(): void {
		const people = mode === 'duo' ? [castAt(picks[0]), castAt(picks[1])] : [castAt(picks[0])];
		const count = mode === 'duo' ? botsAt : botsAt + 1;
		const bots = onLadder()
			? [ladder[round] ?? 'otter']
			: shuffled(CAST.filter((id) => !people.includes(id))).slice(0, count);
		const ladderSkill = isBossRound() ? BOSS_SKILL : (SKILLS[round] ?? 0.5);
		const skill = onLadder() ? ladderSkill : BRAWL_SKILL;
		fight = isBossRound() ? newBossFight(castAt(picks[0])) : newFight(...people, ...bots);
		brains = [
			...people.map(() => null),
			...bots.map((_, i) => createCpu(people.length + i, skill))
		];
		clearEffects();
		go('ready');
	}

	function toLobby(): void {
		hangUp();
		invite = '';
		copied = false;
		problem = null;
		friend = null;
		linked = false;
		match = 0;
		friendReadyFor = 0;
		readyFor = 0;
		net = goOnline(joinCode, castAt(picks[0]), isFighter, {
			onInvite: (link) => {
				invite = link;
			},
			onOpen: (seat) => {
				me = seat;
				linked = true;
				// The host is often in another tab, sending the link.
				sound.play('win');
				if (document.hidden) document.title = 'Your friend is here!';
			},
			onHello: (fighter) => {
				// Only the first hello counts, so a fighter can't change mid-match.
				if (friend) return;
				friend = fighter;
				startOnline(1);
			},
			onAgain: (next) => {
				friendReadyFor = next;
				rematchIfReady();
			},
			onPacket: (packet) => {
				quiet = 0;
				netplay?.receive(packet);
			},
			onProblem: trouble
		});
		go('lobby');
	}

	function trouble(what: OnlineProblem): void {
		hangUp();
		joinCode = null;
		problem = what;
		go('lobby');
	}

	function startOnline(next: number): void {
		match = next;
		const own = castAt(picks[0]);
		const other = friend ?? 'otter';
		fight = me === 0 ? newFight(own, other) : newFight(other, own);
		brains = [];
		netplay = createRollback({ fight, match, me, send: (packet) => net?.send(packet) });
		quiet = 0;
		stalled = 0;
		clearEffects();
		go('ready');
	}

	function rematchIfReady(): void {
		if (readyFor === match + 1 && friendReadyFor === match + 1) startOnline(match + 1);
	}

	/** null while the fight is on. Alone against several bots, losing your last life ends it. */
	function result(): number | null {
		if (mode === 'online' && netplay) return netplay.winner;
		if (fight.winner !== null) return fight.winner;
		if (screen === 'title' || mode !== 'solo') return null;
		return (fight.fighters[0]?.lives ?? 0) > 0 ? null : 1;
	}

	const champion = () => isBossRound() && result() === 0;

	function nextRound(): void {
		sound.play('pick');
		if (mode === 'online') {
			readyFor = match + 1;
			net?.again(readyFor);
			rematchIfReady();
			return;
		}
		if (champion()) {
			toTitle();
			return;
		}
		if (result() === 0) round++;
		startRound();
	}

	function padFor(player: 0 | 1): Pad {
		const pad = player === 0 ? { ...touchPad } : emptyPad();
		const keys = mode === 'duo' ? DUEL_KEYS[player] : SOLO_KEYS;
		for (const code of held) for (const key of keys[code] ?? []) pad[key] = true;
		return pad;
	}

	function burst(x: number, y: number, count: number, speed: number, colors: string[]): void {
		for (let i = 0; i < count; i++) {
			const angle = Math.random() * Math.PI * 2;
			const pace = speed * (0.4 + Math.random() * 0.8);
			sparks.push({
				x,
				y,
				vx: Math.cos(angle) * pace,
				vy: Math.sin(angle) * pace,
				life: 10 + Math.random() * 14,
				size: Math.random() < 0.4 ? 3 : 2,
				color: colors[i % colors.length] ?? '#ffffff'
			});
		}
	}

	function react(events: readonly FightEvent[]): void {
		// The title fight is silent.
		const loud = screen === 'fight';
		for (const event of events) {
			const { x, y } = event;
			if (event.kind === 'hit') {
				const big = event.force > 5;
				const { target } = event;
				flash[target] = big ? 5 : 3;
				bump[target] = 10;
				burst(x, y, big ? 18 : 8, 1.5 + event.force * 0.35, ['#ffffff', '#ffe066', '#ff8a1f']);
				if (!options.calm) shake = Math.max(shake, Math.min(9, event.force));
				if (loud) sound.play(big ? 'smash' : 'hit');
			} else if (event.kind === 'out') {
				const edgeX = clamp(x, -EDGE.side, EDGE.side);
				const edgeY = clamp(y, EDGE.top, EDGE.bottom);
				beams.push({ x: edgeX, y: edgeY, angle: Math.atan2(-40 - edgeY, -edgeX), life: 36 });
				if (!options.calm) shake = 12;
				if (loud) sound.play('out');
			} else if (event.kind === 'land' || event.kind === 'jump') {
				burst(x, y - 1, 4, 0.8, ['#fff3d6', '#d9b48c']);
				if (loud && event.kind === 'jump') sound.play('jump');
			} else if (event.kind === 'pound') {
				burst(x - 14, y - 2, 10, 2, ['#fff3d6', '#d9b48c']);
				burst(x + 14, y - 2, 10, 2, ['#fff3d6', '#d9b48c']);
				if (!options.calm) shake = Math.max(shake, 7);
				if (loud) sound.play('pound');
			} else if (event.kind === 'orb' || event.kind === 'crack' || event.kind === 'power') {
				const count = event.kind === 'power' ? 32 : 10;
				burst(x, y, count, 2, ['#ffffff', '#7ff6ff', '#ff7ad9', '#ffe066']);
				if (loud) sound.play(event.kind);
			} else if (event.kind === 'block') {
				burst(x, y, 6, 1.6, ['#bff4ff', '#ffffff']);
				if (loud) sound.play('block');
			} else if (event.kind === 'rise') {
				burst(x, y, 12, 1.6, ['#ffffff', '#ffb066', '#f55d0a']);
				if (loud) sound.play('rise');
			} else if (loud && event.kind !== 'ledge') {
				sound.play(event.kind);
			}
		}
	}

	function stepEffects(): void {
		sparks = sparks.filter((s) => {
			s.x += s.vx;
			s.y += s.vy;
			s.vx *= 0.93;
			s.vy = s.vy * 0.93 + 0.05;
			return --s.life > 0;
		});
		beams = beams.filter((b) => --b.life > 0);
		shake = shake < 0.5 ? 0 : shake * 0.86;
		for (const timers of [flash, bump]) {
			timers.forEach((left, i) => {
				timers[i] = Math.max(0, left - 1);
			});
		}
		const live = fight.fighters.filter((f) => f.lives > 0 && f.out === 0);
		const x = live.reduce((sum, f) => sum + f.x, 0) / (live.length || 1);
		const y = live.reduce((sum, f) => sum + f.y, 0) / (live.length || 1);
		camera.x += (clamp(x * 0.6, -55, 55) - camera.x) * 0.06;
		camera.y += (clamp((y + 20) * 0.45, -46, 12) - camera.y) * 0.06;
	}

	function update(): void {
		if (screen === 'paused') return;
		tick++;
		wait++;
		stepEffects();
		if (screen === 'ready') {
			if (wait >= READY_TICKS) go('fight');
			return;
		}
		if (screen === 'pick' || screen === 'bots' || screen === 'lobby') return;
		if (screen === 'title' && options.calm) return;
		if (screen === 'fight' && tick % MUSIC_TICKS === 0) sound.music();
		const idle = ending > 0 || screen === 'over';
		// The last knockout plays in slow motion, except online where both games must keep pace.
		const slow = ending > 0 && ending < 50 && tick % 3 !== 0;
		if (mode === 'online' && netplay) {
			const { events, waiting } = netplay.advance(idle ? emptyPad() : padFor(0));
			fight = netplay.fight;
			react(events);
			stalled = waiting ? stalled + 1 : 0;
			quiet++;
			if (netplay.broken || quiet > QUIET_TICKS) {
				trouble(netplay.broken ? 'server' : 'left');
				return;
			}
		} else if (!slow) {
			stepFight(
				fight,
				fight.fighters.map((_, i) => {
					if (idle) return emptyPad();
					return brains[i]?.(fight) ?? (i < 2 ? padFor(i === 0 ? 0 : 1) : emptyPad());
				})
			);
			react(fight.events);
		}
		const winner = result();
		if (winner === null || screen === 'over') return;
		ending++;
		if (ending < ENDING_TICKS) return;
		if (screen === 'title') attract();
		else {
			sound.play(mode !== 'duo' && winner !== mine() ? 'block' : 'win');
			go('over');
		}
	}

	function drawGuard(x: number, y: number, guard: number): void {
		const r = 16 + guard / 10;
		ctx.fillStyle = '#9beeff';
		for (let a = 0; a < 64; a++) {
			if ((a + Math.floor(tick / 3)) % 4 === 0) continue;
			const angle = (a / 64) * Math.PI * 2;
			ctx.fillRect(Math.round(x + Math.cos(angle) * r), Math.round(y + Math.sin(angle) * r), 2, 2);
		}
	}

	function drawDisc(x: number, y: number, r: number, color: string): void {
		ctx.fillStyle = color;
		for (let row = -r; row <= r; row++) {
			const half = Math.round(Math.sqrt(r * r - row * row));
			ctx.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2 + 1, 1);
		}
	}

	function drawOrb(): void {
		const orb = fight.orb;
		if (!orb) return;
		const hues = ['#7ff6ff', '#ff7ad9', '#ffe066'];
		const hue = hues[options.calm ? 0 : Math.floor(tick / 8) % hues.length] ?? '#7ff6ff';
		drawDisc(orb.x, orb.y, ORB_RADIUS + 2, '#1c1226');
		drawDisc(orb.x, orb.y, ORB_RADIUS, hue);
		drawDisc(orb.x - 3, orb.y - 3, 3, '#ffffff');
	}

	function drawAura(x: number, y: number): void {
		const colors = ['#7ff6ff', '#ff7ad9', '#ffe066'];
		for (let i = 0; i < 12; i++) {
			const rise = (tick * 1.4 + i * 17) % 46;
			ctx.fillStyle = colors[i % colors.length] ?? '#ffffff';
			ctx.fillRect(Math.round(x - 15 + ((i * 11) % 31)), Math.round(y - rise), 2, 3);
		}
	}

	function drawFighter(index: number): void {
		const f = fight.fighters[index];
		if (!f || f.lives <= 0 || f.out > 0) return;
		if (f.safe > 0 && f.ledge === 0 && Math.floor(f.safe / 4) % 2 === 0) return;
		drawPuppet(puppetPixels, f, tick, {
			shadow: inShadow(index),
			cheering: fight.winner === index && (ending > 60 || screen === 'over'),
			flash: (flash[index] ?? 0) > 0
		});
		puppetContext.putImageData(puppetImage, 0, 0);
		const jitter = f.freeze > 0 && f.stun > 0 ? (tick % 4 < 2 ? 1 : -1) : 0;
		const x = Math.round(f.x) + jitter;
		const y = Math.round(f.y);
		ctx.save();
		ctx.translate(x, y);
		const spin = f.move === 'rise' && Math.floor(f.moveTick / 3) % 2 === 1 ? -1 : 1;
		ctx.scale(f.face * spin, 1);
		// Hard launches tumble in quarter turns, which keeps the pixels square.
		if (f.stun > 18 && !f.grounded && f.freeze === 0) {
			ctx.translate(0, -20);
			ctx.rotate((-Math.PI / 2) * (Math.floor(f.stun / 5) % 4));
			ctx.translate(0, 20);
		}
		ctx.drawImage(puppet, -ORIGIN_X, -ORIGIN_Y);
		ctx.restore();

		if (f.guarding) drawGuard(f.x, f.y - 20, f.guard);
		if (f.powered > 0) drawAura(f.x, f.y);
		if (screen === 'title') return;
		if (mode === 'duo' && index < 2) {
			const color = index === 0 ? '#ffb066' : '#8fd6ff';
			write(ctx, index === 0 ? 'P1' : 'P2', x, y - 62, { color, align: 'center' });
		} else if (mode !== 'duo' && index === mine()) {
			ctx.fillStyle = '#1c1226';
			ctx.fillRect(x - 5, y - 60, 11, 6);
			ctx.fillStyle = '#ffd166';
			for (let i = 0; i < 4; i++) ctx.fillRect(x - 3 + i, y - 59 + i, 7 - i * 2, 1);
		}
	}

	function drawBeam(beam: Beam): void {
		ctx.save();
		ctx.translate(beam.x, beam.y);
		ctx.rotate(beam.angle);
		const thick = Math.round(beam.life * 1.1);
		ctx.fillStyle = '#f55d0a';
		ctx.fillRect(-20, -thick / 2 - 4, 170, thick + 8);
		ctx.fillStyle = '#ffd166';
		ctx.fillRect(-20, -thick / 2, 190, thick);
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(-20, -thick / 4, 210, thick / 2);
		ctx.restore();
	}

	/** Points to a fighter who has been knocked out of view. */
	function drawFinder(index: number, baseX: number, baseY: number): void {
		const f = fight.fighters[index];
		if (!f || f.out > 0 || f.lives <= 0) return;
		const x = baseX + f.x;
		const y = baseY + f.y - 18;
		if (x > -6 && x < wide + 6 && y > -14 && y < tall + 10) return;
		const px = Math.round(clamp(x, 16, wide - 16));
		const py = Math.round(clamp(y, 44, tall - 60));
		ctx.fillStyle = COLORS[index] ?? '#ffffff';
		ctx.fillRect(px - 13, py - 12, 26, 24);
		ctx.fillStyle = '#4a2268';
		ctx.fillRect(px - 12, py - 11, 24, 22);
		const head = headOf(index);
		if (head) ctx.drawImage(head, px - head.width / 2, py - Math.floor(head.height / 2));
	}

	const inFight = () => ['ready', 'fight', 'paused', 'over'].includes(screen);

	function drawWorld(): void {
		scene.back(ctx, tick, camera.x);
		const baseX = Math.round(wide / 2 - camera.x + (Math.random() - 0.5) * shake);
		const baseY = Math.round(tall * 0.67 - camera.y + (Math.random() - 0.5) * shake);
		ctx.save();
		ctx.translate(baseX, baseY);
		scene.stage(ctx);
		beams.forEach(drawBeam);
		for (let i = fight.fighters.length - 1; i >= 0; i--) drawFighter(i);
		drawOrb();
		for (const shot of fight.shots) {
			const art = shots.get(shot.id);
			if (!art) continue;
			ctx.save();
			ctx.translate(Math.round(shot.x), Math.round(shot.y));
			// The badge stays upright so its check mark reads.
			if (shot.id !== 'otter') {
				ctx.rotate((Math.PI / 2) * (Math.floor(shot.age / 5) % 4) * Math.sign(shot.vx));
			}
			ctx.drawImage(art, -Math.floor(art.width / 2), -Math.floor(art.height / 2));
			ctx.restore();
		}
		for (const s of sparks) {
			ctx.fillStyle = s.color;
			const size = s.life < 6 ? 1 : s.size;
			ctx.fillRect(Math.round(s.x), Math.round(s.y), size, size);
		}
		ctx.restore();
		if (!inFight()) return;
		fight.fighters.forEach((_, i) => {
			drawFinder(i, baseX, baseY);
		});
	}

	function heat(damage: number): { color: string; lower: string } {
		if (damage < 35) return { color: '#ffffff', lower: '#e8dcf2' };
		if (damage < 75) return { color: '#fff2a8', lower: '#ffc52e' };
		if (damage < 115) return { color: '#ffc078', lower: '#ff7a1f' };
		return { color: '#ff8a7a', lower: '#e0213c' };
	}

	function drawLives(lives: number, x: number, y: number): void {
		for (let life = 0; life < LIVES; life++) {
			ctx.fillStyle = life < lives ? '#ffb066' : '#43324f';
			ctx.fillRect(x + life * 8, y, 5, 5);
		}
	}

	function drawScore(i: number): void {
		const f = fight.fighters[i];
		if (!f) return;
		const count = fight.fighters.length;
		const small = count > 2;
		const w = small ? 72 : 130;
		const h = small ? 28 : 36;
		const gap = small ? 3 : 24;
		const x = Math.round(wide / 2 - (count * (w + gap) - gap) / 2 + i * (w + gap));
		const y = tall - h - 6;
		ctx.fillStyle = '#1c1226';
		ctx.fillRect(x, y, w, h);
		ctx.fillStyle = COLORS[i] ?? '#ffffff';
		ctx.fillRect(x + 1, y + 1, w - 2, 2);
		ctx.fillStyle = '#4a2268';
		ctx.fillRect(x + 1, y + 4, 30, h - 5);
		const head = headOf(i);
		if (head) ctx.drawImage(head, x + 16 - head.width / 2, y + h - 2 - head.height);
		const jump = (bump[i] ?? 0) > 0 ? (tick % 4 < 2 ? -2 : 1) : 0;
		const damage = Math.floor(f.damage);
		const style = f.lives > 0 ? heat(damage) : { color: '#7d6a8c' };
		const text = f.lives > 0 ? `${damage}%` : 'OUT';
		if (small) {
			write(ctx, text, x + 34, y + 5 + jump, style);
			drawLives(f.lives, x + 36, y + 19);
			return;
		}
		write(ctx, text, x + 35, y + 5 + jump, { ...style, scale: 2 });
		drawLives(f.lives, x + 37, y + 28);
		write(ctx, LOOKS[f.id].name, x + 128, y + 24, { ...WHITE, align: 'right' });
	}

	function dim(strength: number): void {
		ctx.fillStyle = `rgb(28 18 38 / ${strength})`;
		ctx.fillRect(0, 0, wide, tall);
	}

	function option(
		text: string,
		y: number,
		active: boolean,
		act: () => void,
		middle = wide / 2
	): void {
		const w = text.length * 8 + 22;
		const x = Math.round(middle - w / 2);
		ctx.fillStyle = '#1c1226';
		ctx.fillRect(x - 1, y - 6, w + 2, 22);
		ctx.fillStyle = active ? '#d94a08' : '#4a3260';
		ctx.fillRect(x, y - 5, w, 20);
		ctx.fillStyle = active ? '#ff9a4d' : '#6b4a85';
		ctx.fillRect(x, y - 5, w, 2);
		write(ctx, text, middle, y, { ...WHITE, align: 'center' });
		regions.push({ x, y: y - 6, w, h: 24, act });
	}

	function center(text: string, y: number, style: TextStyle): void {
		write(ctx, text, wide / 2, y, { ...style, align: 'center' });
	}

	/** The arcade screen. Must run while the live fight is still on the canvas. */
	function filmTrailer(w: number, h: number): void {
		if (tube.width !== w || tube.height !== h) {
			tube.width = w;
			tube.height = h;
		}
		tubeContext.imageSmoothingEnabled = false;
		drawTrailer(tubeContext, w, h, options.calm ? STILL_FRAME : wait, {
			action: () => {
				const live = fight.fighters.filter((f) => f.lives > 0 && f.out === 0);
				const x = live.reduce((sum, f) => sum + f.x, 0) / (live.length || 1);
				const y = live.reduce((sum, f) => sum + f.y, 0) / (live.length || 1);
				const left = clamp(wide / 2 - camera.x + x - w / 2, 0, wide - w);
				const top = clamp(tall * 0.67 - camera.y + y - h * 0.68, 0, tall - h);
				tubeContext.drawImage(canvas, Math.round(left), Math.round(top), w, h, 0, 0, w, h);
			},
			puppet: (f, x, y, scale, cheering) => {
				drawPuppet(puppetPixels, f, tick, { shadow: false, cheering, flash: false });
				puppetContext.putImageData(puppetImage, 0, 0);
				tubeContext.drawImage(
					puppet,
					Math.round(x - ORIGIN_X * scale),
					Math.round(y - ORIGIN_Y * scale),
					SIZE * scale,
					SIZE * scale
				);
			}
		});
	}

	function drawTube(x: number, y: number, w: number, h: number): void {
		ctx.fillStyle = '#1c1226';
		ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
		ctx.fillStyle = '#d94a08';
		ctx.fillRect(x - 7, y - 7, w + 14, h + 14);
		ctx.fillStyle = '#ff9a4d';
		ctx.fillRect(x - 7, y - 7, w + 14, 2);
		ctx.fillStyle = '#1c1226';
		ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
		ctx.drawImage(tube, x, y);
		// Scan lines and rounded corners, like an old tube screen.
		ctx.fillStyle = 'rgb(28 18 38 / 0.16)';
		for (let row = 0; row < h; row += 2) ctx.fillRect(x, y + row, w, 1);
		ctx.fillStyle = '#1c1226';
		for (const cx of [x, x + w - 2]) for (const cy of [y, y + h - 2]) ctx.fillRect(cx, cy, 2, 2);
		const act = () => {
			toPick('solo');
		};
		regions.push({ x: x - 8, y: y - 8, w: w + 16, h: h + 16, act });
	}

	/** An error page first: what went wrong, then the invitation to play. */
	function drawTitle(): void {
		const beside = wide > tall;
		const w = beside ? clamp(Math.floor(wide / 2) - 20, 132, 190) : Math.min(220, wide - 60);
		const h = Math.round(w * 0.7);
		filmTrailer(w, h);
		scene.back(ctx, options.calm ? 0 : tick, 0);
		dim(0.62);

		const textWide = 152;
		const gap = beside ? Math.min(34, Math.floor((wide - textWide - w) / 3)) : 0;
		const left = Math.round((wide - textWide - gap - w) / 2);
		const middle = beside ? left + textWide / 2 : wide / 2;
		const textTall = 158;
		const top = Math.round(beside ? (tall - textTall) / 2 + 4 : (tall - 175 - h - 44) / 2 + 12);
		const say = (text: string, y: number, style: TextStyle) => {
			write(ctx, text, middle, y, { ...style, align: 'center' });
		};
		if (options.lost) {
			say('404', top, { ...ORANGE, scale: 5 });
			say('PAGE NOT FOUND', top + 59, WHITE);
			say('THE LINK IS BROKEN', top + 76, SOFT);
			say('OR THE PAGE MOVED.', top + 88, SOFT);
		} else {
			say('LOST &', top + 4, { ...GOLD, scale: 3 });
			say('POUND', top + 36, { ...ORANGE, scale: 3 });
			say('EIGHT FIGHTERS.', top + 76, SOFT);
			say('ONE UNFAIR BOSS.', top + 88, SOFT);
		}

		const tubeX = beside ? left + textWide + gap : Math.round((wide - w) / 2);
		const tubeY = beside ? Math.round((tall - h) / 2) + 4 : top + 114;
		drawTube(tubeX, tubeY, w, h);
		const y = beside ? top + 114 : tubeY + h + 24;
		const glow = options.calm || Math.floor(tick / 30) % 2 === 0;
		option(glow ? '> PLAY <' : '  PLAY  ', y, menuAt === 0, menu[0], middle);
		option('ONLINE', y + 27, menuAt === 1, menu[1], options.touch ? middle : middle - 22);
		if (!options.touch) option('2P', y + 27, menuAt === 2, menu[2], middle + 38);
	}

	const menu = (['solo', 'online', 'duo'] as const).map((next) => () => {
		toPick(next);
	}) as [() => void, () => void, () => void];

	const PICK_WIDE = 293;

	function drawBar(label: string, level: number, x: number, y: number): void {
		write(ctx, label, x, y, SOFT);
		for (let i = 0; i < 5; i++) {
			ctx.fillStyle = i < level ? (level > 4 ? '#f55d0a' : '#ffd166') : '#4a3260';
			ctx.fillRect(x + 44 + i * 8, y + 2, 6, 6);
		}
	}

	function drawChoice(x: number, y: number): void {
		const index = picks[picking];
		const id = castAt(index);
		const accent = picking === 0 ? '#ff8a1f' : '#5fb4ff';
		ctx.fillStyle = accent;
		ctx.fillRect(x - 2, y - 2, PICK_WIDE + 4, 82);
		ctx.fillStyle = '#3a2160';
		ctx.fillRect(x, y, PICK_WIDE, 78);
		ctx.fillStyle = '#7d2d78';
		ctx.fillRect(x, y, 92, 78);
		const model = newFight(id).fighters[0];
		if (model) {
			drawPuppet(puppetPixels, model, tick, {
				shadow: false,
				cheering: !options.calm,
				flash: false
			});
			puppetContext.putImageData(puppetImage, 0, 0);
			// Twice life size, cut off at the waist.
			ctx.save();
			ctx.beginPath();
			ctx.rect(x, y, 92, 78);
			ctx.clip();
			ctx.drawImage(puppet, x + 43 - ORIGIN_X * 2, y + 98 - ORIGIN_Y * 2, SIZE * 2, SIZE * 2);
			ctx.restore();
		}
		const { speed, jump } = STATS[id];
		write(ctx, LOOKS[id].name, x + 99, y + 4, { ...GOLD, scale: 2 });
		write(ctx, BLURBS[id], x + 99, y + 26, WHITE);
		drawBar('SPEED', clamp(Math.round((speed - 1.6) / 0.14), 1, 5), x + 99, y + 40);
		drawBar('JUMP', clamp(Math.round((jump - 4.7) / 0.3), 1, 5), x + 195, y + 40);
		option(
			'CHOOSE',
			y + 60,
			true,
			() => {
				choose(index);
			},
			x + 192
		);
	}

	function drawPick(): void {
		dim(0.72);
		const top = Math.max(14, Math.round((tall - 166) / 2));
		let heading = 'PICK YOUR FIGHTER';
		if (mode === 'duo') heading = `PLAYER ${picking + 1}, PICK A FIGHTER`;
		else if (joinCode) heading = 'A FRIEND WANTS TO FIGHT';
		center(heading, top, GOLD);
		const left = Math.round((wide - PICK_WIDE) / 2);
		drawChoice(left, top + 16);
		CAST.forEach((id, i) => {
			const x = left + i * 37;
			const y = top + 101;
			const active = picks[picking] === i;
			ctx.fillStyle = active ? (picking === 0 ? '#ff8a1f' : '#5fb4ff') : '#1c1226';
			ctx.fillRect(x - 1, y - 1, 36, 28);
			ctx.fillStyle = active ? '#7d2d78' : '#3a2160';
			ctx.fillRect(x, y, 34, 26);
			const head = heads.get(id);
			if (head) {
				ctx.drawImage(
					head,
					x + 17 - Math.floor(head.width / 2),
					y + 13 - Math.floor(head.height / 2)
				);
			}
			const act = () => {
				if (picks[picking] === i) choose(i);
				else {
					picks[picking] = i;
					sound.play('move');
				}
			};
			regions.push({ x, y, w: 36, h: 28, act });
		});
		if (options.touch) {
			center('DOWN BLOCKS. AIR DOWN+HIT POUNDS', top + 137, SOFT);
			center('FALLING? HOLD UP AND TAP SPECIAL', top + 152, SOFT);
			return;
		}
		const { up, left: west, down, right, hit, special } = labels(picking);
		drawHelp(top + 135, [
			...[up, west, down, right].map((key) => ({ key })),
			{ text: 'MOVE ' },
			{ key: hit },
			{ text: 'HIT ' },
			{ key: special },
			{ text: 'SPECIAL' }
		]);
		drawHelp(top + 152, [
			{ key: down },
			{ text: 'BLOCK ' },
			{ key: up },
			{ key: special },
			{ text: 'SAVE ' },
			{ key: down },
			{ key: hit },
			{ text: 'AIR POUND' }
		]);
	}

	const labels = (player: 0 | 1) => {
		if (mode !== 'duo') return KEY_LABELS.solo;
		return player === 0 ? KEY_LABELS.first : KEY_LABELS.second;
	};

	function drawKey(label: string, x: number, y: number, down = false): void {
		ctx.fillStyle = '#1c1226';
		ctx.fillRect(x, y, KEY, KEY);
		const drop = down ? 1 : 0;
		ctx.fillStyle = down ? '#a8410e' : '#8a6fa6';
		ctx.fillRect(x + 1, y + 1, KEY - 2, KEY - 2);
		ctx.fillStyle = down ? '#f55d0a' : '#f4ecff';
		ctx.fillRect(x + 1, y + 1 + drop, KEY - 2, KEY - 4);
		ctx.fillStyle = down ? '#ffffff' : '#2a1a4f';
		KEY_ART[label]?.forEach((row, dy) => {
			Array.from(row).forEach((cell, dx) => {
				if (cell === '#') ctx.fillRect(x + 4 + dx, y + 4 + drop + dy, 1, 1);
			});
		});
	}

	/** A centred line that mixes keyboard keys and words. */
	function drawHelp(y: number, parts: readonly ({ key: string } | { text: string })[]): void {
		const size = (part: (typeof parts)[number]) =>
			'key' in part ? KEY + 1 : part.text.length * 8 + 4;
		let x = Math.round((wide - parts.reduce((sum, part) => sum + size(part), 0)) / 2);
		for (const part of parts) {
			if ('key' in part) drawKey(part.key, x, y);
			else write(ctx, part.text, x + 2, y + 2, SOFT);
			x += size(part);
		}
	}

	/** Keyboard keys beside the island, which light up as they are pressed. */
	function drawKeys(): void {
		for (const player of [0, 1] as const) {
			if (player === 1 && mode !== 'duo') break;
			const pad = padFor(player);
			const keys = labels(player);
			const x = player === 0 ? 6 : wide - KEY * 3 - 8;
			const y = tall - 76;
			drawKey(keys.up, x + KEY + 1, y, pad.up);
			drawKey(keys.left, x, y + KEY + 1, pad.left);
			drawKey(keys.down, x + KEY + 1, y + KEY + 1, pad.down);
			drawKey(keys.right, x + KEY * 2 + 2, y + KEY + 1, pad.right);
			if (mode === 'duo') {
				const above = y - KEY - 4;
				drawKey(keys.hit, x + 6, above, pad.attack);
				drawKey(keys.special, x + KEY + 8, above, pad.special);
				continue;
			}
			const edge = wide - 6 - KEY;
			drawKey(keys.hit, edge, y, pad.attack);
			write(ctx, 'HIT', edge - 2, y + 2, { ...WHITE, align: 'right' });
			drawKey(keys.special, edge, y + KEY + 1, pad.special);
			write(ctx, 'SPECIAL', edge - 2, y + KEY + 3, { ...WHITE, align: 'right' });
		}
	}

	function drawBots(): void {
		dim(0.72);
		const top = Math.round(tall / 2 - 62);
		center('HOW MANY BOTS?', top, { ...GOLD, scale: 2 });
		BOT_CHOICES[mode === 'duo' ? 'duo' : 'solo'].forEach((label, i) => {
			option(label, top + 40 + i * 28, botsAt === i, () => {
				chooseBots(i);
			});
		});
	}

	async function share(): Promise<void> {
		try {
			if (options.touch && 'share' in navigator) {
				await navigator.share({ title: 'Lost & Pound', text: 'Fight me', url: invite });
			} else await navigator.clipboard.writeText(invite);
			copied = true;
		} catch (error) {
			// Closing the share sheet is not a problem; a blocked clipboard is.
			if (!(error instanceof DOMException && error.name === 'AbortError')) {
				window.prompt('Copy this link and send it to a friend', invite);
			}
		}
	}

	function drawLobby(): void {
		dim(0.72);
		const top = Math.round(tall / 2 - 62);
		center('PLAY ONLINE', top, { ...GOLD, scale: 2 });
		const dots = '.'.repeat(1 + (Math.floor(tick / 30) % 3)).padEnd(3);
		if (problem) {
			center(PROBLEMS[problem][0], top + 34, WHITE);
			center(PROBLEMS[problem][1], top + 48, WHITE);
			option('INVITE A FRIEND', top + 80, true, toLobby);
		} else if (linked) center(`WAITING FOR YOUR FRIEND${dots}`, top + 42, WHITE);
		else if (joinCode) center(`CONNECTING${dots}`, top + 42, WHITE);
		else if (invite === '') center(`MAKING YOUR LINK${dots}`, top + 42, WHITE);
		else {
			center('SEND THE LINK TO A FRIEND.', top + 28, WHITE);
			center('KEEP THIS PAGE OPEN.', top + 42, SOFT);
			option(
				copied && !options.touch ? 'LINK COPIED' : options.touch ? 'SEND LINK' : 'COPY LINK',
				top + 66,
				true,
				() => {
					void share();
				}
			);
			center(`WAITING FOR THEM${dots}`, top + 90, SOFT);
		}
		option('BACK', top + 112, false, toTitle);
	}

	function drawResult(mid: number): void {
		dim(0.45);
		const winner = result() ?? 0;
		const won = mode === 'duo' ? winner < 2 : winner === mine();
		let heading = won ? 'YOU WIN!' : 'KNOCKED OUT';
		let next = won && onLadder() ? 'NEXT FIGHT' : won ? 'PLAY AGAIN' : 'TRY AGAIN';
		if (mode === 'duo') {
			heading = won ? `PLAYER ${winner + 1} WINS` : 'THE BOTS WIN';
			next = 'REMATCH';
		} else if (mode === 'online') {
			next = readyFor > match ? 'WAITING FOR FRIEND' : 'REMATCH';
			if (friendReadyFor > match && readyFor <= match) center('YOUR FRIEND WANTS MORE', mid, WHITE);
		} else if (champion()) {
			heading = 'CHAMPION!';
			next = 'DONE';
			center('YOU BEAT THE OTTER', mid, WHITE);
		}
		center(heading, mid - 34, { ...(won ? GOLD : WHITE), scale: 3 });
		option(next, mid + 26, true, nextRound);
		if (mode === 'online') option('LEAVE', mid + 54, false, toTitle);
		else {
			option('PICK ANOTHER FIGHTER', mid + 54, false, () => {
				toPick(mode);
			});
		}
	}

	function drawReady(mid: number): void {
		const boss = isBossRound();
		let label = 'LAST ONE STANDING WINS';
		if (boss) label = 'FINAL BOSS';
		else if (onLadder()) label = `FIGHT ${round + 1} OF ${ladder.length}`;
		center(label, mid - 26, boss ? ORANGE : WHITE);
		const started = wait >= 62;
		center(started ? 'FIGHT!' : 'READY?', mid - 8, { ...(started ? ORANGE : GOLD), scale: 3 });
	}

	function draw(): void {
		regions = [];
		drawWorld();
		if (screen === 'title') {
			drawTitle();
			return;
		}
		if (screen === 'pick') {
			drawPick();
			return;
		}
		if (screen === 'bots') {
			drawBots();
			return;
		}
		if (screen === 'lobby') {
			drawLobby();
			return;
		}
		fight.fighters.forEach((_, i) => {
			drawScore(i);
		});
		if (!options.touch && (screen === 'fight' || screen === 'ready')) drawKeys();
		const mid = Math.round(tall * 0.36);
		if (screen === 'ready') drawReady(mid);
		else if (screen === 'over') drawResult(mid);
		else if (screen === 'paused') {
			dim(0.6);
			center('PAUSED', mid - 20, { ...GOLD, scale: 3 });
			option('KEEP PLAYING', mid + 26, true, resume);
			option('QUIT', mid + 54, false, toTitle);
		} else if (ending > 0) center('K.O.!', mid - 10, { ...ORANGE, scale: 5 });
		else if (stalled > 20) center('WAITING FOR YOUR FRIEND', mid, WHITE);
	}

	function resume(): void {
		held.clear();
		go('fight');
	}

	function pause(): void {
		if (mode !== 'online' && screen === 'fight' && ending === 0) go('paused');
	}

	/** Returns true when the key did something, so the page doesn't also scroll. */
	function menuKey(code: string): boolean {
		const accept = ACCEPT_KEYS.has(code) || (code === 'KeyK' && picking === 1);
		const back = code === 'Escape' || code === 'Backspace';
		const forward = ['ArrowRight', 'KeyD', 'ArrowDown', 'KeyS'].includes(code);
		const turn = forward ? 1 : ['ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW'].includes(code) ? -1 : 0;
		const cycle = (at: number, count: number) => {
			sound.play('move');
			return (at + turn + count) % count;
		};
		if (screen === 'title') {
			if (accept) menu[menuAt]?.();
			else if (turn !== 0) menuAt = cycle(menuAt, options.touch ? 2 : 3);
			else return false;
		} else if (screen === 'pick') {
			if (accept) choose(picks[picking]);
			else if (back) toTitle();
			else if (turn !== 0) picks[picking] = cycle(picks[picking], CAST.length);
			else return false;
		} else if (screen === 'bots') {
			if (accept) chooseBots(botsAt);
			else if (back) toPick(mode);
			else if (turn !== 0) botsAt = cycle(botsAt, BOT_CHOICES.solo.length);
			else return false;
		} else if (screen === 'lobby') {
			if (back) toTitle();
			else if (accept && problem) toLobby();
			else if (accept && invite !== '') void share();
			else return false;
		} else if (screen === 'paused') {
			if (accept || back || code === 'KeyP') resume();
			else return false;
		} else if (accept) {
			// A short wait stops a last-second attack press from skipping the result.
			if (wait > 30) nextRound();
		} else if (back) {
			if (mode === 'online') toTitle();
			else toPick(mode);
		} else return false;
		return true;
	}

	function meantForPage(event: KeyboardEvent): boolean {
		if (event.ctrlKey || event.metaKey || event.altKey) return true;
		const { target } = event;
		if (!(target instanceof Element)) return false;
		if (target.closest('input, textarea, select, [contenteditable], [role="dialog"], dialog')) {
			return true;
		}
		const presses = event.code === 'Enter' || event.code === 'Space';
		return presses && target.closest('a, button') !== null;
	}

	function onKeyDown(event: KeyboardEvent): void {
		if (meantForPage(event)) return;
		void sound.wake();
		const { code } = event;
		if (screen === 'fight' || screen === 'ready') {
			const known = mode === 'duo' ? DUEL_KEYS.some((keys) => code in keys) : code in SOLO_KEYS;
			if (known || code === 'Space') {
				event.preventDefault();
				held.add(code);
			} else if (code === 'Escape' || code === 'KeyP') pause();
		} else if (event.repeat ? code === 'Space' || code.startsWith('Arrow') : menuKey(code)) {
			event.preventDefault();
		}
	}

	function onKeyUp(event: KeyboardEvent): void {
		held.delete(event.code);
	}

	function regionAt(event: MouseEvent): Region | undefined {
		const box = canvas.getBoundingClientRect();
		const x = ((event.clientX - box.left) / box.width) * wide;
		const y = ((event.clientY - box.top) / box.height) * tall;
		return regions.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
	}

	function onTap(event: MouseEvent): void {
		void sound.wake();
		regionAt(event)?.act();
	}

	function onHover(event: MouseEvent): void {
		canvas.style.cursor = regionAt(event) ? 'pointer' : '';
	}

	function onLeave(): void {
		held.clear();
		touchPad = emptyPad();
		pause();
	}

	function onVisibility(): void {
		if (document.hidden) onLeave();
		else document.title = pageTitle;
	}

	/**
	 * Every game pixel covers a whole number of screen pixels, so nothing looks uneven. Phone
	 * pixels are too small for that to show, so there the game fills the width instead.
	 */
	function resize(): void {
		const density = window.devicePixelRatio || 1;
		const fullWide = Math.max(1, Math.round(canvas.clientWidth * density));
		const fullTall = Math.max(1, Math.round(canvas.clientHeight * density));
		const fit = Math.min(fullWide / MIN_WIDE, fullTall / MIN_TALL);
		const scale = options.touch && density >= 2 ? fit : Math.max(1, Math.floor(fit));
		const nextWide = Math.max(MIN_WIDE, Math.ceil(fullWide / scale));
		const nextTall = Math.max(MIN_TALL, Math.ceil(fullTall / scale));
		if (nextWide === wide && nextTall === tall) return;
		wide = canvas.width = nextWide;
		tall = canvas.height = nextTall;
		ctx.imageSmoothingEnabled = false;
		scene = createScene(wide, tall);
		draw();
	}

	let last = performance.now();
	let owed = 0;
	let request = 0;

	function frame(now: number): void {
		request = requestAnimationFrame(frame);
		owed = Math.min(owed + now - last, TICK_MS * 5);
		last = now;
		if (owed < TICK_MS) return;
		while (owed >= TICK_MS) {
			owed -= TICK_MS;
			update();
		}
		draw();
	}

	attract();
	resize();
	if (joinCode) {
		mode = 'online';
		go('pick');
	}
	window.addEventListener('keydown', onKeyDown);
	window.addEventListener('keyup', onKeyUp);
	window.addEventListener('blur', onLeave);
	document.addEventListener('visibilitychange', onVisibility);
	canvas.addEventListener('click', onTap);
	canvas.addEventListener('mousemove', onHover);
	request = requestAnimationFrame(frame);

	return {
		resize,
		touch(pad) {
			void sound.wake();
			touchPad = pad;
		},
		setMuted(muted) {
			sound.setMuted(muted);
		},
		destroy() {
			cancelAnimationFrame(request);
			hangUp();
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('keyup', onKeyUp);
			window.removeEventListener('blur', onLeave);
			document.removeEventListener('visibilitychange', onVisibility);
			canvas.removeEventListener('click', onTap);
			canvas.removeEventListener('mousemove', onHover);
			sound.close();
		}
	};
}
