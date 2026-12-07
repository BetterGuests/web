export type FighterId =
	'otter' | 'beaver' | 'raccoon' | 'flamingo' | 'bear' | 'frog' | 'goose' | 'moose';
export type MoveName = 'jab' | 'side' | 'up' | 'air' | 'pound' | 'quake' | 'shot' | 'rise';

export interface Pad {
	left: boolean;
	right: boolean;
	up: boolean;
	down: boolean;
	jump: boolean;
	attack: boolean;
	special: boolean;
}

interface Stats {
	speed: number;
	jump: number;
	weight: number;
	power: number;
	reach: number;
	shotSpeed: number;
	shotLift: number;
}

export const STATS: Readonly<Record<FighterId, Stats>> = {
	otter: {
		speed: 2.2,
		jump: 5.5,
		weight: 1,
		power: 1,
		reach: 1.05,
		shotSpeed: 3.4,
		shotLift: -1
	},
	beaver: {
		speed: 1.75,
		jump: 5,
		weight: 1,
		power: 1,
		reach: 1.05,
		shotSpeed: 3.4,
		shotLift: -1
	},
	raccoon: {
		speed: 2.3,
		jump: 5.5,
		weight: 1,
		power: 1,
		reach: 1,
		shotSpeed: 2.8,
		shotLift: -2.2
	},
	flamingo: {
		speed: 1.95,
		jump: 5.7,
		weight: 1,
		power: 1,
		reach: 1.1,
		shotSpeed: 2.4,
		shotLift: -2.8
	},
	bear: { speed: 1.75, jump: 5, weight: 1, power: 1, reach: 1.12, shotSpeed: 2.8, shotLift: -1.8 },
	frog: { speed: 2.1, jump: 6.2, weight: 1, power: 1, reach: 1, shotSpeed: 3.6, shotLift: -0.8 },
	goose: { speed: 2.25, jump: 5.4, weight: 1, power: 1, reach: 1, shotSpeed: 3, shotLift: -2 },
	moose: { speed: 1.85, jump: 5, weight: 1, power: 1, reach: 1.12, shotSpeed: 3.2, shotLift: -1.4 }
};

export const BOSS_STATS: Readonly<Stats> = {
	speed: 2.7,
	jump: 5.9,
	weight: 1.6,
	power: 1.7,
	reach: 1.25,
	shotSpeed: 5,
	shotLift: -0.6
};

interface Move {
	total: number;
	from: number;
	to: number;
	damage: number;
	base: number;
	growth: number;
	angle: number;
	x: number;
	y: number;
	r: number;
}

export const MOVES: Readonly<Record<MoveName, Move>> = {
	jab: {
		total: 15,
		from: 3,
		to: 6,
		damage: 4,
		base: 1.5,
		growth: 0.9,
		angle: 30,
		x: 15,
		y: -19,
		r: 9
	},
	side: {
		total: 32,
		from: 11,
		to: 16,
		damage: 14,
		base: 2.6,
		growth: 4.5,
		angle: 36,
		x: 20,
		y: -18,
		r: 13
	},
	up: {
		total: 28,
		from: 6,
		to: 12,
		damage: 10,
		base: 3,
		growth: 5,
		angle: 82,
		x: 5,
		y: -42,
		r: 15
	},
	air: {
		total: 24,
		from: 5,
		to: 12,
		damage: 9,
		base: 2.2,
		growth: 3.6,
		angle: 42,
		x: 13,
		y: -16,
		r: 13
	},
	pound: {
		total: 600,
		from: 12,
		to: 599,
		damage: 12,
		base: 2.4,
		growth: 3.4,
		angle: -78,
		x: 0,
		y: 0,
		r: 13
	},
	quake: {
		total: 22,
		from: 1,
		to: 5,
		damage: 8,
		base: 2.8,
		growth: 2.6,
		angle: 68,
		x: 0,
		y: -6,
		r: 30
	},
	shot: {
		total: 26,
		from: 10,
		to: 10,
		damage: 6,
		base: 1.6,
		growth: 1.3,
		angle: 35,
		x: 12,
		y: -22,
		r: 6
	},
	rise: {
		total: 34,
		from: 3,
		to: 18,
		damage: 7,
		base: 2.6,
		growth: 2.2,
		angle: 72,
		x: 4,
		y: -24,
		r: 16
	}
};

export interface Ledge {
	x: number;
	y: number;
	half: number;
}

export const ISLAND_HALF = 112;
export const PERCHES: readonly Ledge[] = [
	{ x: -66, y: -43, half: 27 },
	{ x: 66, y: -43, half: 27 },
	{ x: 0, y: -84, half: 25 }
];
export const EDGE = { side: 222, top: -205, bottom: 118 };
export const LIVES = 3;

const GRAVITY = 0.28;
const MAX_FALL = 4.4;
const RISE_SPEED = 6.5;
const SHOT_WAIT = 55;
const GUARD_MAX = 100;
const RESPAWN_TICKS = 60;
const LEDGE_TICKS = 150;
const POUND_SPEED = 8;
export const ORB_FIRST = 480;
export const ORB_WAIT = 900;
export const ORB_LIFE = 900;
export const ORB_HITS = 3;
export const ORB_RADIUS = 9;
export const POWERED_TICKS = 480;
const POWERED_BOOST = 1.5;

export interface Fighter {
	id: FighterId;
	boss: boolean;
	powered: number;
	x: number;
	y: number;
	vx: number;
	vy: number;
	face: 1 | -1;
	damage: number;
	lives: number;
	grounded: boolean;
	airJump: boolean;
	canRise: boolean;
	spent: boolean;
	move: MoveName | null;
	moveTick: number;
	/** Who this swing has already hit, one bit per fighter and one for the orb. */
	landedHits: number;
	swing: number;
	stun: number;
	freeze: number;
	safe: number;
	guarding: boolean;
	guard: number;
	shotWait: number;
	drop: number;
	ledge: number;
	ledgeWait: number;
	out: number;
	before: Pad;
}

export interface Shot {
	owner: number;
	id: FighterId;
	power: number;
	x: number;
	y: number;
	vx: number;
	vy: number;
	age: number;
}

export type FightEvent =
	| { kind: 'hit'; x: number; y: number; force: number; target: number }
	| { kind: 'block' | 'jump' | 'land' | 'throw' | 'rise' | 'swing' | 'ledge'; x: number; y: number }
	| { kind: 'pound' | 'orb' | 'crack' | 'power'; x: number; y: number }
	| { kind: 'out'; x: number; y: number; target: number };

export interface Orb {
	x: number;
	y: number;
	hits: number;
	age: number;
}

export interface Fight {
	orb: Orb | null;
	orbWait: number;
	/** Two to four, every one for themselves. */
	fighters: Fighter[];
	shots: Shot[];
	events: FightEvent[];
	tick: number;
	winner: number | null;
}

export function emptyPad(): Pad {
	return {
		left: false,
		right: false,
		up: false,
		down: false,
		jump: false,
		attack: false,
		special: false
	};
}

export function statsFor(f: Pick<Fighter, 'id' | 'boss'>): Stats {
	return f.boss ? BOSS_STATS : STATS[f.id];
}

function powerOf(f: Fighter): number {
	return statsFor(f).power * (f.powered > 0 ? POWERED_BOOST : 1);
}

function newFighter(id: FighterId, x: number, boss = false): Fighter {
	return {
		id,
		boss,
		powered: 0,
		x,
		y: 0,
		vx: 0,
		vy: 0,
		face: x < 0 ? 1 : -1,
		damage: 0,
		lives: LIVES,
		grounded: true,
		airJump: true,
		canRise: true,
		spent: false,
		move: null,
		moveTick: 0,
		landedHits: 0,
		swing: 0,
		stun: 0,
		freeze: 0,
		safe: 0,
		guarding: false,
		guard: GUARD_MAX,
		shotWait: 0,
		drop: 0,
		ledge: 0,
		ledgeWait: 0,
		out: 0,
		before: emptyPad()
	};
}

export const MAX_FIGHTERS = 4;
const ORB_BIT = 1 << MAX_FIGHTERS;
const STARTS: readonly (readonly number[])[] = [
	[],
	[-62],
	[-62, 62],
	[-80, 80, 4],
	[-84, 84, -28, 28]
];

export function newFight(...ids: FighterId[]): Fight {
	const starts = STARTS[ids.length] ?? [];
	return {
		orb: null,
		orbWait: ORB_FIRST,
		fighters: ids.map((id, i) => newFighter(id, starts[i] ?? 0)),
		shots: [],
		events: [],
		tick: 0,
		winner: null
	};
}

/** One player against the boss otter. */
export function newBossFight(id: FighterId): Fight {
	const fight = newFight(id, 'otter');
	fight.fighters[1] = newFighter('otter', 62, true);
	return fight;
}

/** A separate copy to rewind to. */
export function copyFight(fight: Fight): Fight {
	return {
		orb: fight.orb && { ...fight.orb },
		orbWait: fight.orbWait,
		fighters: fight.fighters.map((f) => ({ ...f, before: { ...f.before } })),
		shots: fight.shots.map((shot) => ({ ...shot })),
		events: [],
		tick: fight.tick,
		winner: fight.winner
	};
}

export function stepFight(fight: Fight, pads: readonly Pad[]): void {
	fight.events = [];
	fight.tick++;
	fight.fighters.forEach((f, i) => {
		stepFighter(fight, f, i, pads[i] ?? emptyPad());
	});
	// Find every hit before applying any, so trades are fair to both sides.
	const hits: { a: Fighter; b: Fighter; target: number; move: MoveName }[] = [];
	for (const a of fight.fighters) {
		fight.fighters.forEach((b, target) => {
			if (a !== b && a.move && strikes(a, b, target)) hits.push({ a, b, target, move: a.move });
		});
	}
	for (const { a, b, target, move } of hits) {
		a.landedHits |= 1 << target;
		const way = move === 'quake' ? (b.x < a.x ? -1 : 1) : a.face;
		hurt(fight, b, target, move, powerOf(a), way, a);
	}
	stepOrb(fight);
	stepShots(fight);
	settle(fight);
}

function settle(fight: Fight): void {
	if (fight.winner !== null) return;
	const standing = fight.fighters.filter((f) => f.lives > 0);
	if (standing.length > 1) return;
	// If the last two fall together, the less damaged one wins.
	const last = fight.fighters.filter((f) => f.out === RESPAWN_TICKS);
	const best = standing[0] ?? last.sort((a, b) => a.damage - b.damage)[0];
	fight.winner = best ? fight.fighters.indexOf(best) : 0;
}

/** Browsers may disagree on the last digit of a sine, which would split an online match. */
const exact = (value: number) => Math.round(value * 10000) / 10000;

function stepOrb(fight: Fight): void {
	const orb = fight.orb;
	if (!orb) {
		if (--fight.orbWait > 0) return;
		fight.orb = { x: 0, y: -62, hits: ORB_HITS, age: 0 };
		fight.events.push({ kind: 'orb', x: 0, y: -62 });
		return;
	}
	orb.age++;
	orb.x = exact(Math.sin(orb.age / 80) * 84);
	orb.y = exact(-62 + Math.sin(orb.age / 34) * 30);
	for (const f of fight.fighters) {
		if (!f.move || f.move === 'shot' || (f.landedHits & ORB_BIT) !== 0 || !isStriking(f)) continue;
		const move = MOVES[f.move];
		const reach = statsFor(f).reach;
		const dx = f.x + move.x * reach * f.face - orb.x;
		const dy = f.y + move.y - orb.y;
		if (!within(dx, dy, move.r * reach + ORB_RADIUS)) continue;
		f.landedHits |= ORB_BIT;
		if (crackOrb(fight, f)) return;
	}
	if (orb.age >= ORB_LIFE) removeOrb(fight);
}

function within(dx: number, dy: number, r: number): boolean {
	return dx * dx + dy * dy <= r * r;
}

function crackOrb(fight: Fight, by: Fighter): boolean {
	const orb = fight.orb;
	if (!orb) return true;
	orb.hits--;
	if (orb.hits > 0) {
		fight.events.push({ kind: 'crack', x: orb.x, y: orb.y });
		return false;
	}
	by.powered = POWERED_TICKS;
	fight.events.push({ kind: 'power', x: orb.x, y: orb.y });
	removeOrb(fight);
	return true;
}

function removeOrb(fight: Fight): void {
	fight.orb = null;
	fight.orbWait = ORB_WAIT;
}

function stepFighter(fight: Fight, f: Fighter, index: number, pad: Pad): void {
	if (f.lives <= 0) return;
	if (f.out > 0) {
		f.out--;
		if (f.out === 0) comeBack(f, index);
		f.before = { ...pad };
		return;
	}
	if (f.freeze > 0) {
		f.freeze--;
		return;
	}
	const pressed = {
		jump: pad.jump && !f.before.jump,
		attack: pad.attack && !f.before.attack,
		special: pad.special && !f.before.special,
		down: pad.down && !f.before.down,
		up: pad.up && !f.before.up
	};
	f.before = { ...pad };
	if (f.safe > 0) f.safe--;
	if (f.powered > 0) f.powered--;
	if (f.shotWait > 0) f.shotWait--;
	if (f.drop > 0) f.drop--;
	if (f.ledgeWait > 0) f.ledgeWait--;

	if (f.ledge > 0) {
		hang(fight, f, pad, pressed.jump || pressed.up, pressed.down);
		return;
	}

	const stats = statsFor(f);
	const way = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);

	if (f.stun > 0) {
		f.stun--;
		f.vx *= 0.975;
		f.guarding = false;
	} else {
		f.guarding = pad.down && f.grounded && f.y === 0 && f.move === null && f.guard > 0;
		if (f.move === null && !f.spent && !f.guarding) {
			if (way !== 0 && f.grounded) f.face = way > 0 ? 1 : -1;
			if (pressed.down && f.grounded && f.y < 0) {
				f.drop = 10;
				f.grounded = false;
				f.y += 1;
			}
			if (pressed.jump) jump(fight, f, stats.jump);
			if (pressed.special) startSpecial(fight, f, pad, way);
			else if (pressed.attack) startAttack(fight, f, pad, way);
		}
		const rooted = f.guarding || (f.move !== null && f.grounded);
		if (f.grounded) {
			const target = rooted ? 0 : way * stats.speed;
			f.vx += (target - f.vx) * (rooted ? 0.16 : 0.3);
		} else {
			const limit = stats.speed * (f.spent ? 0.75 : 1);
			if (way !== 0 && f.vx * way < limit) f.vx += way * 0.17;
			else f.vx *= 0.98;
		}
	}
	f.guard = f.guarding ? f.guard - 0.7 : Math.min(GUARD_MAX, f.guard + 0.35);
	if (f.guarding && f.guard <= 0) breakGuard(f);

	if (f.move) runMove(fight, f, index, f.move);
	travel(fight, f, pad);
	if (f.y > EDGE.bottom || f.y < EDGE.top || Math.abs(f.x) > EDGE.side) knockOut(fight, f, index);
}

function jump(fight: Fight, f: Fighter, speed: number): void {
	if (!f.grounded) {
		if (!f.airJump) return;
		f.airJump = false;
	}
	f.vy = f.grounded ? -speed : -speed * 0.94;
	f.grounded = false;
	fight.events.push({ kind: 'jump', x: f.x, y: f.y });
}

function begin(f: Fighter, move: MoveName): void {
	f.move = move;
	f.moveTick = 0;
	f.landedHits = 0;
	f.swing++;
}

function startAttack(fight: Fight, f: Fighter, pad: Pad, way: number): void {
	if (pad.up) begin(f, 'up');
	else if (f.grounded) {
		begin(f, way === 0 ? 'jab' : 'side');
		if (way !== 0) f.vx = way * 2.4;
	} else {
		if (way !== 0) f.face = way > 0 ? 1 : -1;
		begin(f, pad.down ? 'pound' : 'air');
		if (pad.down) f.airJump = false;
	}
	fight.events.push({ kind: 'swing', x: f.x, y: f.y });
}

function startSpecial(fight: Fight, f: Fighter, pad: Pad, way: number): void {
	if (way !== 0) f.face = way > 0 ? 1 : -1;
	if (pad.up) {
		if (!f.canRise) return;
		f.canRise = false;
		f.grounded = false;
		f.vy = -RISE_SPEED;
		f.vx = way * 1.6;
		begin(f, 'rise');
		fight.events.push({ kind: 'rise', x: f.x, y: f.y });
	} else if (f.shotWait === 0) {
		f.shotWait = SHOT_WAIT;
		begin(f, 'shot');
	}
}

function runMove(fight: Fight, f: Fighter, index: number, name: MoveName): void {
	f.moveTick++;
	const move = MOVES[name];
	if (name === 'pound') {
		f.vx = 0;
		if (f.moveTick < move.from) f.vy = -GRAVITY;
		else if (f.moveTick === move.from) f.vy = POUND_SPEED;
	}
	if (name === 'shot' && f.moveTick === move.from) {
		const stats = statsFor(f);
		const shot = {
			owner: index,
			id: f.id,
			power: powerOf(f),
			x: f.x + move.x * f.face,
			y: f.y + move.y,
			vx: stats.shotSpeed * f.face,
			vy: stats.shotLift,
			age: 0
		};
		fight.shots.push(shot);
		fight.events.push({ kind: 'throw', x: shot.x, y: shot.y });
	}
	if (f.moveTick < move.total) return;
	f.move = null;
	if (name === 'rise' && !f.grounded) f.spent = true;
}

function travel(fight: Fight, f: Fighter, pad: Pad): void {
	const oldX = f.x;
	const oldY = f.y;
	f.x += f.vx;
	if (f.grounded) {
		if (!floorUnder(f)) f.grounded = false;
		return;
	}
	f.vy = Math.min(f.vy + GRAVITY, Math.max(f.vy, MAX_FALL));
	f.y += f.vy;

	if (f.y > 3 && f.y < 60 && Math.abs(f.x) < ISLAND_HALF) {
		if (Math.abs(oldX) >= ISLAND_HALF || oldY > 3) {
			f.x = ISLAND_HALF * (oldX < 0 ? -1 : 1);
			f.vx = 0;
		}
	}
	if (f.vy < 0) return;
	const floor = floorCrossed(f, oldY);
	if (floor !== null) land(fight, f, floor);
	else if (f.stun === 0 && f.ledgeWait === 0 && !pad.down) grabLedge(fight, f);
}

function floorUnder(f: Fighter): boolean {
	if (f.y === 0) return Math.abs(f.x) <= ISLAND_HALF;
	return PERCHES.some((p) => p.y === f.y && Math.abs(f.x - p.x) <= p.half);
}

function floorCrossed(f: Fighter, oldY: number): number | null {
	if (f.drop === 0) {
		for (const p of PERCHES) {
			if (oldY <= p.y && f.y >= p.y && Math.abs(f.x - p.x) <= p.half) return p.y;
		}
	}
	return oldY <= 3 && f.y >= 0 && Math.abs(f.x) <= ISLAND_HALF ? 0 : null;
}

function land(fight: Fight, f: Fighter, y: number): void {
	f.y = y;
	if (f.stun > 8 && f.vy > 3) {
		f.vy *= -0.65;
	} else {
		f.vy = 0;
		f.grounded = true;
		f.stun = Math.min(f.stun, 8);
		if (f.move === 'pound') quake(fight, f);
		else if (f.move && f.move !== 'shot') f.move = null;
	}
	f.airJump = true;
	f.canRise = true;
	f.spent = false;
	fight.events.push({ kind: 'land', x: f.x, y });
}

function quake(fight: Fight, f: Fighter): void {
	const alreadyHit = f.landedHits;
	begin(f, 'quake');
	f.landedHits = alreadyHit;
	fight.events.push({ kind: 'pound', x: f.x, y: f.y });
}

function grabLedge(fight: Fight, f: Fighter): void {
	const past = Math.abs(f.x) - ISLAND_HALF;
	if (f.move === 'pound' || past < 0 || past > 11 || f.y < 4 || f.y > 42) return;
	const side = f.x < 0 ? -1 : 1;
	f.x = side * (ISLAND_HALF + 5);
	f.y = 30;
	f.vx = 0;
	f.vy = 0;
	f.face = side < 0 ? 1 : -1;
	f.move = null;
	f.spent = false;
	f.airJump = true;
	f.canRise = true;
	f.ledge = LEDGE_TICKS;
	f.safe = Math.max(f.safe, 24);
	fight.events.push({ kind: 'ledge', x: f.x, y: f.y });
}

function hang(fight: Fight, f: Fighter, pad: Pad, up: boolean, down: boolean): void {
	f.ledge--;
	const inward = f.face > 0 ? pad.right : pad.left;
	const climb = up || (inward && f.ledge < LEDGE_TICKS - 12);
	if (!climb && !down && f.ledge > 0) return;
	f.ledge = 0;
	f.ledgeWait = 30;
	if (!climb) return;
	f.vy = -5.3;
	f.vx = f.face * 1.5;
	f.safe = Math.max(f.safe, 22);
	fight.events.push({ kind: 'jump', x: f.x, y: f.y });
}

function strikes(a: Fighter, b: Fighter, target: number): boolean {
	if (
		!a.move ||
		a.move === 'shot' ||
		(a.landedHits & (1 << target)) !== 0 ||
		!isStriking(a) ||
		!canBeHit(b)
	)
		return false;
	const move = MOVES[a.move];
	const reach = statsFor(a).reach;
	return touches(b, a.x + move.x * reach * a.face, a.y + move.y, move.r * reach);
}

function isStriking(f: Fighter): boolean {
	if (!f.move || f.freeze > 0) return false;
	const { from, to } = MOVES[f.move];
	return f.moveTick >= from && f.moveTick <= to;
}

function canBeHit(f: Fighter): boolean {
	return f.lives > 0 && f.out === 0 && f.safe === 0;
}

function touches(f: Fighter, x: number, y: number, r: number): boolean {
	const dx = x - Math.max(f.x - 7, Math.min(f.x + 7, x));
	const dy = y - Math.max(f.y - 36, Math.min(f.y, y));
	return dx * dx + dy * dy <= r * r;
}

const AIM = Object.fromEntries(
	Object.entries(MOVES).map(([name, { angle }]) => {
		const radians = (angle * Math.PI) / 180;
		return [name, { x: exact(Math.cos(radians)), y: exact(Math.sin(radians)) }];
	})
) as Record<MoveName, { x: number; y: number }>;

function hurt(
	fight: Fight,
	b: Fighter,
	target: number,
	name: MoveName,
	power: number,
	way: number,
	attacker: Fighter | null
): void {
	const move = MOVES[name];
	if (b.guarding) {
		b.guard -= move.damage * 2.6;
		b.vx = way * 1.6;
		if (attacker) attacker.freeze = 4;
		fight.events.push({ kind: 'block', x: b.x - way * 8, y: b.y - 20 });
		if (b.guard <= 0) breakGuard(b);
		return;
	}
	b.damage = Math.min(999, b.damage + move.damage * power);
	const force = ((move.base + (move.growth * b.damage) / 100) * power) / statsFor(b).weight;
	b.vx = AIM[name].x * force * way;
	b.vy = -AIM[name].y * force;
	if (b.grounded && b.vy > 0) b.vy *= -0.8;
	b.grounded = false;
	b.face = way > 0 ? -1 : 1;
	b.move = null;
	b.spent = false;
	b.ledge = 0;
	b.ledgeWait = 20;
	b.stun = Math.round(6 + force * 4.6);
	const pause = Math.min(11, Math.round(2 + force));
	b.freeze = pause;
	if (attacker) attacker.freeze = pause;
	fight.events.push({ kind: 'hit', x: b.x - way * 5, y: b.y - 20, force, target });
}

function breakGuard(f: Fighter): void {
	f.guard = 30;
	f.guarding = false;
	f.stun = 75;
}

function stepShots(fight: Fight): void {
	fight.shots = fight.shots.filter((shot) => {
		shot.age++;
		shot.vy += 0.11;
		shot.x += shot.vx;
		shot.y += shot.vy;
		if (shot.vy > 0 && shot.y > -4 && shot.y < 6 && Math.abs(shot.x) < ISLAND_HALF) {
			shot.y = -4;
			shot.vy *= -0.75;
		}
		const orb = fight.orb;
		if (orb && within(shot.x - orb.x, shot.y - orb.y, MOVES.shot.r + ORB_RADIUS)) {
			const owner = fight.fighters[shot.owner];
			if (owner) crackOrb(fight, owner);
			return false;
		}
		const target = fight.fighters.findIndex(
			(f, i) => i !== shot.owner && canBeHit(f) && touches(f, shot.x, shot.y, MOVES.shot.r)
		);
		const b = fight.fighters[target];
		if (b) {
			hurt(fight, b, target, 'shot', shot.power, shot.vx > 0 ? 1 : -1, null);
			return false;
		}
		return shot.age < 95 && shot.y < EDGE.bottom;
	});
}

function knockOut(fight: Fight, f: Fighter, index: number): void {
	fight.events.push({ kind: 'out', x: f.x, y: f.y, target: index });
	f.lives--;
	f.out = RESPAWN_TICKS;
}

function comeBack(f: Fighter, index: number): void {
	const { id, boss, lives } = f;
	Object.assign(f, newFighter(id, index % 2 === 0 ? -30 : 30, boss), { lives });
	f.y = -120;
	f.grounded = false;
	f.safe = 130;
}
