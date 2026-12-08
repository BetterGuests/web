import { LOOKS } from './art.ts';
import { createCpu } from './cpu.ts';
import { goOnline, type Online, type OnlineProblem } from './online.ts';
import { ORIGIN_X, ORIGIN_Y, SIZE, drawPuppet, pictureCanvas } from './puppet.ts';
import { createRollback, type Rollback } from './rollback.ts';
import {
	EDGE,
	LIVES,
	MAX_FIGHTERS,
	MOVES,
	ORB_RADIUS,
	STATS,
	emptyPad,
	newBossFight,
	newFight,
	stepFight,
	type Fight,
	type FightEvent,
	type Fighter,
	type FighterId,
	type Pad
} from './rules.ts';
import { createScene, type Scene } from './scene.ts';
import { createSound } from './sound.ts';
import { STAGES, stageAt, stageForMatch } from './stages.ts';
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
const BOT_CHOICES = ['NO BOTS', '1 BOT', '2 BOTS'];
const MAX_RIVALS = 3;
/** The space between fighters on the opponent carousel. */
const RIVAL_GAP = 92;
const MENU_WIDE = 290;
/** How long the cabinet's promo takes to dissolve into the live game, in ticks. */
const DISSOLVE_TICKS = 24;
const PROMO_WIDE = 176;
/** Rewinds that move a fighter further than this are real teleports, such as a knockout. */
const MAX_EASE = 48;
const VERDICTS = {
	sent: 'CHECKING THE RESULT',
	checked: 'RESULT CHECKED BY SERVER',
	disputed: 'RESULT COULD NOT BE CHECKED'
};
const COLORS = ['#f55d0a', '#3d8bd9', '#3aa65e', '#d9a521'];
const SKILLS = [0.12, 0.3, 0.5];
const BRAWL_SKILL = 0.3;
/** The boss otter hits so hard that it has to think slowly to be beatable. */
const BOSS_SKILL = 0.15;
/** Ten seconds without a word from the friend means they are gone. */
const QUIET_TICKS = 600;
const SWIPE_PX = 28;
const TICK_MS = 1000 / 60;
/** Screens faster than about 67 Hz. */
const FAST_FRAME_MS = 15;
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
	KeyW: ['up'],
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

const SHOUT_TICKS = 40;
const PAD_KEYS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'special'] as const;
const ACCEPT_KEYS = new Set(['Enter', 'NumpadEnter', 'Space', 'KeyZ', 'KeyF', 'KeyJ']);

const KEY = 13;
const KEY_LABELS = {
	solo: { up: 'W', left: 'A', down: 'S', right: 'D', hit: 'J', special: 'K' },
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
	J: ['..###', '...#.', '...#.', '#..#.', '.##..'],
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
	/** Starts taking input, and dissolves the cabinet's promo into the live title screen. */
	enter: () => void;
	/** Back to the promo. */
	leave: () => void;
	/** The middle part of the canvas that shows through the cabinet's screen, as shares of it. */
	frame: (wide: number, tall: number) => void;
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
		/** Starts on the screen of the arcade cabinet, showing the promo and ignoring input. */
		docked: boolean;
		touch: boolean;
		calm: boolean;
		/** The code from an invite link, to go straight to a friend's game. */
		join: string | null;
		onScreen: (screen: Screen) => void;
		/** Escape on the first screen. */
		onExit?: () => void;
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
	/** The last picture before leaving, which fades out instead of cutting. */
	const ghost = document.createElement('canvas');
	const ghostContext = context2d(ghost);
	const models = new Map(CAST.map((id) => [id, newFight(id).fighters[0]]));

	const heads = new Map<string, HTMLCanvasElement>();
	const shots = new Map<FighterId, HTMLCanvasElement>();
	for (const id of CAST) {
		heads.set(id, pictureCanvas(LOOKS[id].head));
		heads.set(`${id}-shadow`, pictureCanvas(LOOKS[id].head, true));
		shots.set(id, pictureCanvas(LOOKS[id].shot));
	}

	const sound = createSound();
	let scene: Scene;
	let painted = 0;
	let trip = Math.floor(Math.random() * STAGES.length);
	let wide = 0;
	let tall = 0;

	let screen: Screen = 'title';
	let tick = 0;
	let wait = 0;
	let mode: Mode = 'solo';
	/** The row of the first screen the keyboard is on: opponent, how many, then the buttons. */
	let row = 0;
	let menuAt = 0;
	let mapAt = 0;
	let botsAt = 0;
	const rivals: FighterId[] = ['raccoon', 'goose', 'moose'];
	let rivalCount = 1;
	/** How far the carousel still has to slide, in cards. */
	let glide = 0;

	let inside = !options.docked;
	/** 1 shows only the promo, 0 only the game. */
	let promo = options.docked ? 1 : 0;
	let ghosting = 0;
	let view = { wide: 1, tall: 1 };

	/** Where each fighter is drawn, between the last tick and this one. */
	const spots = Array.from({ length: MAX_FIGHTERS }, () => ({
		x: 0,
		y: 0,
		fromX: 0,
		fromY: 0,
		easeX: 0,
		easeY: 0
	}));
	let blend = 1;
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
	let verdict: 'none' | 'sent' | 'checked' | 'disputed' = 'none';
	let verdictWinner: number | null = null;
	let ending = 0;
	let shake = 0;
	let sparks: Spark[] = [];
	let beams: Beam[] = [];
	const shouts = new Map<number, { x: number; y: number; hits: number; life: number }>();
	const flash = [0, 0, 0, 0];
	const bump = [0, 0, 0, 0];
	const camera = { x: 0, y: 0, fromX: 0, fromY: 0 };
	let regions: Region[] = [];

	const held = new Set<string>();
	/** Presses since the last tick, so a very quick tap still counts. */
	const tapped = new Set<string>();
	let touchPad = emptyPad();
	const touchTaps = emptyPad();
	let swipeFrom: number | null = null;
	let swiped = false;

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
		shouts.clear();
		flash.fill(0);
		bump.fill(0);
		shake = 0;
		ending = 0;
	}

	/** Two computer players fight for the trailer. */
	function attract(): void {
		fight = newFight('otter', castAt(1 + Math.floor(Math.random() * (CAST.length - 1))));
		fight.stage = mapAt > 0 ? mapAt - 1 : Math.floor(Math.random() * STAGES.length);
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
		else if (mode === 'duo') go('bots');
		else startLadder();
	}

	function chooseBots(index: number): void {
		botsAt = index;
		sound.play('pick');
		startRound();
	}

	/** One opponent leads on to two more and the boss; several are fought together. */
	function startLadder(): void {
		round = 0;
		const first = rivals[0] ?? 'raccoon';
		const others = CAST.filter((id) => id !== 'otter' && id !== first && id !== castAt(picks[0]));
		ladder = [first, ...shuffled(others).slice(0, SKILLS.length - 1), 'otter'];
		startRound();
	}

	const onLadder = () => mode === 'solo' && rivalCount === 1;
	const isBossRound = () => onLadder() && round === ladder.length - 1;

	/** Everyone the last opponent could be, leaving out the ones already chosen. */
	const offered = () => CAST.filter((id) => !rivals.slice(0, rivalCount - 1).includes(id));

	function turnRival(turn: number): void {
		const list = offered();
		const at = list.indexOf(rivals[rivalCount - 1] ?? 'raccoon');
		rivals[rivalCount - 1] = list[(at + turn + list.length) % list.length] ?? 'raccoon';
		if (!options.calm) glide = clamp(glide + turn, -1.6, 1.6);
		sound.play('move');
	}

	function setRivals(count: number): void {
		rivalCount = clamp(count, 1, MAX_RIVALS);
		const list = offered();
		const last = rivals[rivalCount - 1];
		if (!last || !list.includes(last)) rivals[rivalCount - 1] = list[0] ?? 'raccoon';
		glide = 0;
		sound.play('move');
	}

	function turnMap(turn: number): void {
		mapAt = (mapAt + turn + STAGES.length + 1) % (STAGES.length + 1);
		if (mapAt > 0) fight.stage = mapAt - 1;
		sound.play('move');
	}

	function startRound(): void {
		const people = mode === 'duo' ? [castAt(picks[0]), castAt(picks[1])] : [castAt(picks[0])];
		let bots = rivals.slice(0, rivalCount);
		if (onLadder()) bots = [ladder[round] ?? 'otter'];
		else if (mode === 'duo') {
			bots = shuffled(CAST.filter((id) => !people.includes(id))).slice(0, botsAt);
		}
		const ladderSkill = isBossRound() ? BOSS_SKILL : (SKILLS[round] ?? 0.5);
		const skill = onLadder() ? ladderSkill : BRAWL_SKILL;
		fight = isBossRound() ? newBossFight(castAt(picks[0])) : newFight(...people, ...bots);
		fight.stage = mapAt > 0 ? mapAt - 1 : trip++ % STAGES.length;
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
		net = goOnline(joinCode, castAt(picks[0]), {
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
			onVerdict: (checked, winner) => {
				if (checked !== match) return;
				verdict = winner === null ? 'disputed' : 'checked';
				verdictWinner = winner;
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
		fight.stage = stageForMatch(match);
		brains = [];
		netplay = createRollback({ fight, match, me, send: (packet) => net?.send(packet) });
		quiet = 0;
		stalled = 0;
		verdict = 'none';
		verdictWinner = null;
		clearEffects();
		go('ready');
	}

	function rematchIfReady(): void {
		if (readyFor === match + 1 && friendReadyFor === match + 1) startOnline(match + 1);
	}

	/** null while the fight is on. Alone against several bots, losing your last life ends it. */
	function result(): number | null {
		if (mode === 'online' && netplay) return verdictWinner ?? netplay.winner;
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
		const pad = emptyPad();
		if (player === 0) {
			for (const key of PAD_KEYS) pad[key] = touchPad[key] || touchTaps[key];
		}
		const keys = mode === 'duo' ? DUEL_KEYS[player] : SOLO_KEYS;
		for (const codes of [held, tapped]) {
			for (const code of codes) for (const key of keys[code] ?? []) pad[key] = true;
		}
		return pad;
	}

	function forgetTaps(): void {
		tapped.clear();
		for (const key of PAD_KEYS) touchTaps[key] = false;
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

	function shout(target: number, x: number, y: number, hits: number): void {
		shouts.set(target, { x, y, hits, life: SHOUT_TICKS });
	}

	function drawShouts(): void {
		for (const [target, call] of shouts) {
			write(ctx, `${call.hits} HITS`, Math.round(call.x), Math.round(call.y), {
				...GOLD,
				align: 'center'
			});
			call.y -= 0.2;
			if (--call.life <= 0) shouts.delete(target);
		}
	}

	function drawWind(f: Fighter, x: number, y: number): void {
		ctx.fillStyle = '#ffffff';
		if (f.move === 'twirl' || f.move === 'fling') {
			for (let i = 0; i < 7; i++) {
				const swing = Math.sin(tick / 2 + i * 1.7) * (8 + i * 2.5);
				ctx.fillRect(Math.round(x + swing - 5), y - 2 - i * 6, 10, 1);
			}
		}
		if (f.move === 'gulp' && f.moveTick <= MOVES.gulp.to) {
			for (let i = 0; i < 10; i++) {
				const far = 40 - ((tick * 2 + i * 9) % 34);
				const spread = Math.round(((i % 5) - 2) * far * 0.2);
				ctx.fillRect(Math.round(x + f.face * (8 + far)), y - 22 + spread, 3, 1);
			}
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
				if (event.combo > 1) shout(target, x, y - 24, event.combo);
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

	/** Remembers where everyone was drawn, then eases over any jump a rewind caused. */
	function moveSpots(): void {
		const nudges = mode === 'online' ? (netplay?.nudges ?? []) : [];
		fight.fighters.forEach((f, i) => {
			const spot = spots[i];
			if (!spot) return;
			const nudge = nudges[i];
			if (nudge && Math.abs(nudge.x) + Math.abs(nudge.y) < MAX_EASE) {
				spot.easeX += nudge.x;
				spot.easeY += nudge.y;
			}
			spot.easeX = Math.abs(spot.easeX) < 0.5 ? 0 : spot.easeX * 0.75;
			spot.easeY = Math.abs(spot.easeY) < 0.5 ? 0 : spot.easeY * 0.75;
			spot.fromX = spot.x;
			spot.fromY = spot.y;
			spot.x = f.x + spot.easeX;
			spot.y = f.y + spot.easeY;
			if (Math.abs(spot.x - spot.fromX) + Math.abs(spot.y - spot.fromY) > MAX_EASE) {
				spot.fromX = spot.x;
				spot.fromY = spot.y;
			}
		});
	}

	const between = (from: number, to: number) => from + (to - from) * blend;

	function update(): void {
		camera.fromX = camera.x;
		camera.fromY = camera.y;
		step();
		moveSpots();
	}

	function step(): void {
		if (screen === 'paused') return;
		tick++;
		wait++;
		promo = clamp(promo + (inside ? -1 : 1) / DISSOLVE_TICKS, 0, 1);
		if (ghosting > 0) ghosting--;
		glide = Math.abs(glide) < 0.01 ? 0 : glide * 0.8;
		stepEffects();
		if (screen === 'ready') {
			forgetTaps();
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
			const { events, waiting, ran } = netplay.advance(idle ? emptyPad() : padFor(0));
			if (ran) forgetTaps();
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
			forgetTaps();
			react(fight.events);
		}
		const recording = verdict === 'none' ? netplay?.recording : null;
		if (recording) {
			verdict = 'sent';
			const [a, b] = fight.fighters;
			if (a && b) net?.report(match, [a.id, b.id], recording);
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
		const spot = spots[index];
		if (!f || !spot || f.lives <= 0 || f.out > 0 || f.heldBy >= 0) return;
		if (f.safe > 0 && f.ledge === 0 && Math.floor(f.safe / 4) % 2 === 0) return;
		drawPuppet(puppetPixels, f, tick, {
			shadow: inShadow(index),
			cheering: fight.winner === index && (ending > 60 || screen === 'over'),
			flash: (flash[index] ?? 0) > 0
		});
		puppetContext.putImageData(puppetImage, 0, 0);
		const jitter = f.freeze > 0 && f.stun > 0 ? (tick % 4 < 2 ? 1 : -1) : 0;
		const x = Math.round(between(spot.fromX, spot.x)) + jitter;
		const y = Math.round(between(spot.fromY, spot.y));
		ctx.save();
		ctx.translate(x, y);
		const whirling = f.move === 'rise' || f.move === 'twirl' || f.move === 'fling';
		const spin = whirling && Math.floor(f.moveTick / 3) % 2 === 1 ? -1 : 1;
		const puffed = f.holding >= 0;
		ctx.scale(f.face * spin * (puffed ? 1.4 : 1), puffed ? 1.1 : 1);
		if (f.stun > 18 && !f.grounded && f.freeze === 0) {
			ctx.translate(0, -20);
			ctx.rotate((-Math.PI / 2) * (Math.floor(f.stun / 5) % 4));
			ctx.translate(0, 20);
		}
		ctx.drawImage(puppet, -ORIGIN_X, -ORIGIN_Y);
		ctx.restore();

		drawWind(f, x, y);
		if (f.guarding) drawGuard(x, y - 20, f.guard);
		if (f.powered > 0) drawAura(x, y);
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

	function paintScene(): void {
		painted = fight.stage;
		scene = createScene(wide, tall, stageAt(painted));
	}

	function drawWorld(): void {
		const cameraX = between(camera.fromX, camera.x);
		const cameraY = between(camera.fromY, camera.y);
		if (painted !== fight.stage) paintScene();
		scene.back(ctx, tick, cameraX);
		const baseX = Math.round(wide / 2 - cameraX + (Math.random() - 0.5) * shake);
		const baseY = Math.round(tall * 0.67 - cameraY + (Math.random() - 0.5) * shake);
		ctx.save();
		ctx.translate(baseX, baseY);
		scene.stage(ctx);
		beams.forEach(drawBeam);
		for (let i = fight.fighters.length - 1; i >= 0; i--) drawFighter(i);
		drawShouts();
		drawOrb();
		for (const shot of fight.shots) {
			const art = shots.get(shot.id);
			if (!art) continue;
			ctx.save();
			const behind = screen === 'fight' || screen === 'title' ? 1 - blend : 0;
			ctx.translate(Math.round(shot.x - shot.vx * behind), Math.round(shot.y - shot.vy * behind));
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

	/** The cabinet's promo. Must run while the live fight is still on the canvas. */
	function filmPromo(): void {
		const w = Math.round(PROMO_WIDE / view.wide);
		const h = Math.round((w * view.tall * tall) / wide);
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

	function drawPromo(): void {
		const h = Math.ceil(tall * view.tall);
		const top = Math.floor((tall - h) / 2);
		// On tall phones, the top and bottom rows stretch out to cover the rest of the canvas.
		ctx.drawImage(tube, 0, 0, tube.width, 1, 0, 0, wide, top);
		ctx.drawImage(tube, 0, tube.height - 1, tube.width, 1, 0, top + h, wide, tall - top - h);
		ctx.drawImage(tube, 0, top, wide, h);
	}

	function drawArrow(x: number, y: number, h: number, turn: -1 | 1): void {
		ctx.fillStyle = '#1c1226';
		ctx.fillRect(x - 1, y - 1, 26, h + 2);
		ctx.fillStyle = row === 0 ? '#d94a08' : '#4a3260';
		ctx.fillRect(x, y, 24, h);
		ctx.fillStyle = row === 0 ? '#ff9a4d' : '#6b4a85';
		ctx.fillRect(x, y, 24, 2);
		const push = !options.calm && glide * turn > 0.2 ? turn * 2 : 0;
		const tip = x + 12 + turn * 5 + push;
		const mid = y + Math.floor(h / 2);
		ctx.fillStyle = '#ffffff';
		for (let i = 0; i < 10; i++) ctx.fillRect(tip - turn * i, mid - i, 1, i * 2 + 1);
		const act = () => {
			row = 0;
			turnRival(turn);
		};
		regions.push({ x: x - 4, y: y - 4, w: 32, h: h + 8, act });
	}

	/** The opponent in the middle, with the next ones waiting at the sides. */
	function drawCarousel(x: number, y: number, w: number, h: number): void {
		const list = offered();
		const at = list.indexOf(rivals[rivalCount - 1] ?? 'raccoon');
		ctx.fillStyle = row === 0 ? '#ff8a1f' : '#1c1226';
		ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
		ctx.save();
		ctx.beginPath();
		ctx.rect(x, y, w, h);
		ctx.clip();
		ctx.fillStyle = '#3a2160';
		ctx.fillRect(x, y, w, h);
		ctx.fillStyle = '#7d2d78';
		ctx.fillRect(x + Math.round((w - RIVAL_GAP) / 2), y, RIVAL_GAP, h);
		const alpha = ctx.globalAlpha;
		for (const place of [-2, -1, 1, 2, 0]) {
			const offset = (place + glide) * RIVAL_GAP;
			if (Math.abs(offset) > (w + RIVAL_GAP) / 2) continue;
			const id = list[(at + place + list.length * 2) % list.length] ?? 'raccoon';
			const model = models.get(id);
			if (!model) continue;
			const near = 1 - Math.min(1, Math.abs(offset) / RIVAL_GAP);
			const middle = x + w / 2 + offset;
			drawPuppet(puppetPixels, model, tick, {
				shadow: false,
				cheering: place === 0 && !options.calm,
				flash: false
			});
			puppetContext.putImageData(puppetImage, 0, 0);
			ctx.globalAlpha = alpha * (0.35 + near * 0.65);
			ctx.drawImage(
				puppet,
				Math.round(middle) - 1 - ORIGIN_X * 2,
				y + h + 20 - ORIGIN_Y * 2,
				SIZE * 2,
				SIZE * 2
			);
		}
		ctx.restore();
	}

	function drawRivals(y: number): void {
		const w = 34;
		const left = Math.round(wide / 2 - (w * 3 + 16) / 2) + 44;
		write(ctx, 'OPPONENTS', left - 8, y + 7, { ...(row === 1 ? GOLD : SOFT), align: 'right' });
		for (let i = 0; i < MAX_RIVALS; i++) {
			const x = left + i * (w + 8);
			const last = i === rivalCount - 1;
			ctx.fillStyle = last ? '#ff8a1f' : '#1c1226';
			ctx.fillRect(x - 1, y - 1, w + 2, 24);
			ctx.fillStyle = i < rivalCount ? '#7d2d78' : '#3a2160';
			ctx.fillRect(x, y, w, 22);
			const head = heads.get(rivals[i] ?? 'raccoon');
			if (i < rivalCount && head) {
				ctx.drawImage(
					head,
					x + w / 2 - Math.floor(head.width / 2),
					y + 11 - Math.floor(head.height / 2)
				);
			} else write(ctx, `${i + 1}`, x + w / 2, y + 7, { ...SOFT, align: 'center' });
			const act = () => {
				row = 0;
				setRivals(i + 1);
			};
			regions.push({ x: x - 4, y: y - 2, w: w + 8, h: 27, act });
		}
	}

	function drawTitle(): void {
		if (promo > 0) filmPromo();
		if (promo < 1) {
			ctx.save();
			ctx.globalAlpha = 1 - promo;
			drawMenu();
			ctx.restore();
		}
		if (promo > 0) {
			ctx.save();
			ctx.globalAlpha = promo;
			drawPromo();
			ctx.restore();
		}
		if (!inside) regions = [];
	}

	function drawMapPicker(y: number): void {
		const middle = Math.round(wide / 2);
		const picked = row === 2;
		for (const [text, turn] of [
			['<', -1],
			['>', 1]
		] as const) {
			const act = () => {
				row = 2;
				turnMap(turn);
			};
			option(text, y, picked, act, middle + turn * 82);
		}
		center(mapAt > 0 ? stageAt(mapAt - 1).name : 'ALL MAPS', y + 1, picked ? GOLD : SOFT);
	}

	function drawMenu(): void {
		dim(0.66);
		const top = Math.max(8, Math.round((tall - 188) / 2));
		const left = Math.round((wide - MENU_WIDE) / 2);
		const middle = Math.round(wide / 2);
		write(ctx, 'LOST &', middle - 8, top, { ...GOLD, scale: 2, align: 'right' });
		write(ctx, 'POUND', middle + 8, top, { ...ORANGE, scale: 2 });
		const heading = rivalCount === 1 ? 'PICK YOUR OPPONENT' : `PICK OPPONENT ${rivalCount}`;
		center(heading, top + 21, WHITE);
		drawCarousel(left + 32, top + 32, MENU_WIDE - 64, 59);
		drawArrow(left, top + 32, 59, -1);
		drawArrow(left + MENU_WIDE - 24, top + 32, 59, 1);
		const rival = rivals[rivalCount - 1] ?? 'raccoon';
		center(LOOKS[rival].name, top + 94, { ...GOLD, scale: 2 });
		drawRivals(top + 115);
		drawMapPicker(top + 147);
		const y = top + 172;
		const chosen = row < 3 ? 0 : menuAt;
		option('FIGHT', y, chosen === 0, menu[0], options.touch ? middle - 42 : middle - 64);
		option('ONLINE', y, chosen === 1, menu[1], options.touch ? middle + 34 : middle + 12);
		if (!options.touch) option('2P', y, chosen === 2, menu[2], middle + 76);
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
		const model = models.get(id);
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
			center('DOWN BLOCKS. JUMP, THEN HIT POUNDS', top + 137, SOFT);
			center('FALLING? HOLD UP AND TAP SPECIAL', top + 152, SOFT);
			center('SPECIAL+DOWN TWIRLS, +SIDE GULPS', top + 167, SOFT);
			return;
		}
		const { up, left: west, down, right, hit, special } = labels(picking);
		drawHelp(top + 135, [
			...[up, west, down, right].map((key) => ({ key })),
			{ text: 'MOVE ' },
			...(mode === 'duo' ? [] : [{ text: 'SPACE JUMP ' }]),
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
			{ text: 'JUMP+' },
			{ key: hit },
			{ text: 'POUND' }
		]);
		drawHelp(top + 169, [
			{ key: down },
			{ key: special },
			{ text: 'TWIRL ' },
			{ key: west },
			{ key: special },
			{ text: 'GULP ' },
			{ key: hit },
			{ key: hit },
			{ key: hit },
			{ text: 'COMBO' }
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
			write(ctx, 'SPACE JUMP', edge + KEY, y - KEY + 1, { ...WHITE, align: 'right' });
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
		BOT_CHOICES.forEach((label, i) => {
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
		if (mode === 'online' && verdict !== 'none') center(VERDICTS[verdict], mid - 50, SOFT);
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
		center(stageAt(fight.stage).name, mid - 42, SOFT);
		center(label, mid - 26, boss ? ORANGE : WHITE);
		const started = wait >= 62;
		center(started ? 'FIGHT!' : 'READY?', mid - 8, { ...(started ? ORANGE : GOLD), scale: 3 });
	}

	function draw(): void {
		drawScreen();
		if (ghosting === 0) return;
		ctx.globalAlpha = ghosting / DISSOLVE_TICKS;
		ctx.drawImage(ghost, 0, 0, wide, tall);
		ctx.globalAlpha = 1;
	}

	function drawScreen(): void {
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
		forgetTaps();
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
			const upright = ['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(code);
			if (accept) menu[row < 3 ? 0 : menuAt]?.();
			else if (back && options.onExit) options.onExit();
			else if (upright) row = cycle(row, 4);
			else if (turn === 0) return false;
			else if (row === 0) turnRival(turn);
			else if (row === 1) setRivals(rivalCount + turn);
			else if (row === 2) turnMap(turn);
			else menuAt = cycle(menuAt, options.touch ? 2 : 3);
		} else if (screen === 'pick') {
			if (accept) choose(picks[picking]);
			else if (back) toTitle();
			else if (turn !== 0) picks[picking] = cycle(picks[picking], CAST.length);
			else return false;
		} else if (screen === 'bots') {
			if (accept) chooseBots(botsAt);
			else if (back) toPick(mode);
			else if (turn !== 0) botsAt = cycle(botsAt, BOT_CHOICES.length);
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
		if (!inside || meantForPage(event)) return;
		void sound.wake();
		const { code } = event;
		if (screen === 'fight' || screen === 'ready') {
			const known = mode === 'duo' ? DUEL_KEYS.some((keys) => code in keys) : code in SOLO_KEYS;
			if (known || code === 'Space') {
				event.preventDefault();
				held.add(code);
				if (!event.repeat) tapped.add(code);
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
		if (!inside || swiped) return;
		void sound.wake();
		regionAt(event)?.act();
	}

	function onPress(event: PointerEvent): void {
		swipeFrom = event.clientX;
		swiped = false;
	}

	function onRelease(event: PointerEvent): void {
		const moved = event.clientX - (swipeFrom ?? event.clientX);
		swipeFrom = null;
		if (!inside || Math.abs(moved) < SWIPE_PX || (screen !== 'title' && screen !== 'pick')) return;
		swiped = true;
		if (screen === 'title') row = 0;
		menuKey(moved < 0 ? 'ArrowRight' : 'ArrowLeft');
	}

	/** Outside a fight, the on-screen pad and buttons work the menus. */
	function touchMenu(was: Pad, now: Pad): void {
		const codes = {
			left: 'ArrowLeft',
			right: 'ArrowRight',
			up: 'ArrowUp',
			down: 'ArrowDown',
			attack: 'Enter',
			jump: 'Enter',
			special: 'Escape'
		};
		const key = PAD_KEYS.find((name) => now[name] && !was[name]);
		if (key) menuKey(codes[key]);
	}

	function onHover(event: MouseEvent): void {
		canvas.style.cursor = regionAt(event) ? 'pointer' : '';
	}

	function onLeave(): void {
		held.clear();
		forgetTaps();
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
		paintScene();
		draw();
	}

	let last = performance.now();
	let owed = 0;
	let request = 0;
	let usualFrame = TICK_MS;

	/**
	 * The fight always runs at 60 ticks a second. A 60 Hz screen shows each tick as soon as it
	 * happens; faster screens also get the moments in between.
	 */
	function frame(now: number): void {
		request = requestAnimationFrame(frame);
		const passed = now - last;
		last = now;
		usualFrame += (Math.min(passed, TICK_MS * 2) - usualFrame) * 0.1;
		// Timers wobble by a millisecond or so, which would otherwise skip or double a tick.
		owed += Math.abs(passed - TICK_MS) < 2 ? TICK_MS : passed;
		owed = Math.min(owed, TICK_MS * 5);
		const fast = usualFrame < FAST_FRAME_MS;
		let ran = false;
		while (owed >= TICK_MS - 0.01) {
			owed = Math.max(0, owed - TICK_MS);
			update();
			ran = true;
		}
		if (!ran && !fast) return;
		blend = fast ? owed / TICK_MS : 1;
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
	canvas.addEventListener('pointerdown', onPress);
	canvas.addEventListener('pointerup', onRelease);
	canvas.addEventListener('mousemove', onHover);
	request = requestAnimationFrame(frame);
	void sound.load();

	return {
		resize,
		enter() {
			inside = true;
			row = 0;
			void sound.wake();
		},
		leave() {
			if (screen !== 'title') {
				ghost.width = wide;
				ghost.height = tall;
				ghostContext.drawImage(canvas, 0, 0);
				ghosting = DISSOLVE_TICKS;
				toTitle();
			}
			inside = false;
			held.clear();
			forgetTaps();
			canvas.style.cursor = '';
		},
		frame(nextWide, nextTall) {
			view = { wide: nextWide, tall: nextTall };
		},
		touch(pad) {
			if (!inside) return;
			void sound.wake();
			const was = touchPad;
			touchPad = pad;
			if (screen === 'fight' || screen === 'ready') {
				for (const key of PAD_KEYS) touchTaps[key] ||= pad[key] && !was[key];
			} else touchMenu(was, pad);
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
			canvas.removeEventListener('pointerdown', onPress);
			canvas.removeEventListener('pointerup', onRelease);
			canvas.removeEventListener('mousemove', onHover);
			sound.close();
		}
	};
}
