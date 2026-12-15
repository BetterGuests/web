import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCpu } from './cpu.ts';
import {
	EDGE,
	LIVES,
	ORB_FIRST,
	STATS,
	emptyPad,
	newBossFight,
	newFight,
	statsFor,
	stepFight,
	type Fight,
	type Fighter,
	type FighterId,
	type Pad
} from './rules.ts';
import { STAGES } from './stages.ts';

const IDLE = emptyPad();

function fighter(fight: Fight, index: number): Fighter {
	const found = fight.fighters[index];
	assert.ok(found);
	return found;
}

function press(...keys: (keyof Pad)[]): Pad {
	const pad = emptyPad();
	for (const key of keys) pad[key] = true;
	return pad;
}

function seeded(seed: number): () => number {
	return () => {
		seed = (seed * 1664525 + 1013904223) % 4294967296;
		return seed / 4294967296;
	};
}

function sideHitAt(damage: number): number {
	const fight = newFight('raccoon', 'raccoon');
	fighter(fight, 0).x = 0;
	fighter(fight, 1).x = 24;
	fighter(fight, 1).damage = damage;
	let force = 0;
	for (let i = 0; i < 30; i++) {
		stepFight(fight, [press('right', 'attack'), IDLE]);
		for (const event of fight.events) if (event.kind === 'hit') force = event.force;
	}
	return force;
}

void test('the same hit launches a damaged fighter further', () => {
	assert.ok(sideHitAt(0) > 0);
	assert.ok(sideHitAt(120) > sideHitAt(0) * 2);
});

void test('guarding stops damage', () => {
	const fight = newFight('raccoon', 'beaver');
	fighter(fight, 0).x = 0;
	fighter(fight, 1).x = 24;
	let blocked = false;
	for (let i = 0; i < 20; i++) {
		stepFight(fight, [press('right', 'attack'), press('down')]);
		blocked ||= fight.events.some((event) => event.kind === 'block');
	}
	assert.ok(blocked);
	assert.equal(fighter(fight, 1).damage, 0);
});

void test('falling off costs a life and the fighter comes back undamaged', () => {
	const fight = newFight('raccoon', 'flamingo');
	fighter(fight, 0).damage = 80;
	fighter(fight, 0).y = EDGE.bottom + 1;
	fighter(fight, 0).grounded = false;
	stepFight(fight, [IDLE, IDLE]);
	assert.equal(fighter(fight, 0).lives, LIVES - 1);
	for (let i = 0; i < 70; i++) stepFight(fight, [IDLE, IDLE]);
	assert.equal(fighter(fight, 0).damage, 0);
	assert.equal(fighter(fight, 0).out, 0);
});

void test('a computer match always ends with a winner', () => {
	const cast: FighterId[] = [
		'otter',
		'beaver',
		'raccoon',
		'flamingo',
		'bear',
		'frog',
		'goose',
		'moose'
	];
	let seed = 1;
	for (const a of cast) {
		for (const b of cast) {
			const fight = newFight(a, b);
			const random = seeded(seed++);
			const left = createCpu(0, 0.6, random);
			const right = createCpu(1, 0.6, random);
			while (fight.winner === null && fight.tick < 60 * 60 * 6) {
				stepFight(fight, [left(fight), right(fight)]);
			}
			assert.notEqual(fight.winner, null, `${a} against ${b} never finished`);
		}
	}
});

void test('the boss otter beats everyone at equal skill', () => {
	const rivals: FighterId[] = ['beaver', 'raccoon', 'flamingo', 'bear', 'frog', 'goose', 'moose'];
	let wins = 0;
	for (let round = 0; round < 35; round++) {
		const fight = newBossFight(rivals[round % rivals.length] ?? 'beaver');
		const random = seeded(round + 100);
		const left = createCpu(0, 0.6, random);
		const right = createCpu(1, 0.6, random);
		while (fight.winner === null && fight.tick < 60 * 60 * 6) {
			stepFight(fight, [left(fight), right(fight)]);
		}
		if (fight.winner === 1) wins++;
	}
	assert.ok(wins >= 32, `the boss won only ${wins} of 35`);
});

void test('every playable fighter hits and flies the same, except the boss', () => {
	for (const stats of Object.values(STATS)) {
		assert.equal(stats.power, 1);
		assert.equal(stats.weight, 1);
	}
	const fight = newBossFight('otter');
	const player = fighter(fight, 0);
	const boss = fighter(fight, 1);
	assert.ok(statsFor(boss).power > statsFor(player).power);
	assert.ok(statsFor(boss).weight > statsFor(player).weight);
});

void test('down and attack in the air pounds the ground and hits a nearby fighter', () => {
	const fight = newFight('raccoon', 'beaver');
	const a = fighter(fight, 0);
	const b = fighter(fight, 1);
	a.x = 0;
	a.y = -60;
	a.grounded = false;
	b.x = 26;
	let pounded = false;
	for (let i = 0; i < 40; i++) {
		stepFight(fight, [press('down', 'attack'), IDLE]);
		pounded ||= fight.events.some((event) => event.kind === 'pound');
	}
	assert.ok(pounded);
	assert.ok(b.damage > 0);
});

void test('breaking the orb powers up the fighter who lands the last hit', () => {
	const fight = newFight('raccoon', 'beaver');
	for (let i = 0; i < ORB_FIRST; i++) stepFight(fight, [IDLE, IDLE]);
	const a = fighter(fight, 0);
	for (let i = 0; i < 400 && fight.orb; i++) {
		a.x = fight.orb.x - 12;
		a.y = fight.orb.y + 19;
		a.vx = 0;
		a.vy = 0;
		a.face = 1;
		a.grounded = false;
		stepFight(fight, [i % 30 === 0 ? press('right', 'attack') : IDLE, IDLE]);
	}
	assert.equal(fight.orb, null);
	assert.ok(a.powered > 0);
});

void test('four fighters brawl until one is left', () => {
	for (let seed = 1; seed <= 10; seed++) {
		const fight = newFight('moose', 'frog', 'goose', 'bear');
		const random = seeded(seed);
		const brains = [0, 1, 2, 3].map((i) => createCpu(i, 0.5, random));
		while (fight.winner === null && fight.tick < 60 * 60 * 6) {
			stepFight(
				fight,
				brains.map((brain) => brain(fight))
			);
		}
		assert.notEqual(fight.winner, null);
		assert.equal(fight.fighters.filter((f) => f.lives > 0).length, 1);
	}
});

void test('jump then hit pounds, but not past the island edge', () => {
	for (const [x, expected] of [
		[0, 'pound'],
		[150, 'air']
	] as const) {
		const fight = newFight('raccoon', 'beaver');
		const a = fighter(fight, 0);
		a.x = x;
		a.y = -60;
		a.grounded = false;
		stepFight(fight, [press('attack'), IDLE]);
		assert.equal(a.move, expected);
	}
});

void test('a powered fighter knocks out a fresh rival in two hits with any attack', () => {
	for (const keys of [['attack'], ['right', 'attack'], ['up', 'attack']] as const) {
		const fight = newFight('raccoon', 'beaver');
		const a = fighter(fight, 0);
		const b = fighter(fight, 1);
		let hits = 0;
		for (let swing = 0; swing < 2; swing++) {
			Object.assign(a, { x: 0, y: 0, vx: 0, vy: 0, grounded: true, move: null, freeze: 0 });
			Object.assign(b, { x: keys[0] === 'up' ? 5 : 20, y: 0, vx: 0, vy: 0, grounded: true });
			Object.assign(b, { stun: 0, freeze: 0 });
			a.face = 1;
			a.powered = 100;
			a.before = emptyPad();
			for (let i = 0; i < 40 && hits === swing; i++) {
				stepFight(fight, [press(...keys), IDLE]);
				if (fight.events.some((event) => event.kind === 'hit')) hits++;
			}
		}
		assert.equal(hits, 2);
		for (let i = 0; i < 200 && b.lives === LIVES; i++) stepFight(fight, [IDLE, IDLE]);
		assert.equal(b.lives, LIVES - 1, keys.join('+'));
	}
});

void test('every map has floor under the starts and a computer match on it ends', () => {
	for (const [index, stage] of STAGES.entries()) {
		assert.ok(stage.half >= 90, `${stage.name} is too narrow for four fighters`);
		const fight = newFight('otter', 'goose', 'moose', 'frog');
		fight.stage = index;
		stepFight(fight, [IDLE, IDLE, IDLE, IDLE]);
		assert.ok(fight.fighters.every((f) => f.grounded && f.y === 0));
		const random = seeded(index + 7);
		const brains = [0, 1, 2, 3].map((i) => createCpu(i, 0.5, random));
		while (fight.winner === null && fight.tick < 60 * 60 * 6) {
			stepFight(
				fight,
				brains.map((brain) => brain(fight))
			);
		}
		assert.notEqual(fight.winner, null, `${stage.name} never finished`);
	}
});

void test('every ledge on every map can be reached by jumping', () => {
	for (const { name, perches } of STAGES) {
		const heights = [0, ...perches.map((p) => -p.y)].sort((a, b) => a - b);
		heights.slice(1).forEach((height, i) => {
			assert.ok(height - (heights[i] ?? 0) <= 45, `${name} has a ledge out of reach`);
		});
	}
});

function faceOff(gap = 24): [Fight, Fighter, Fighter] {
	const fight = newFight('raccoon', 'beaver');
	const a = fighter(fight, 0);
	const b = fighter(fight, 1);
	a.x = 0;
	a.face = 1;
	b.x = gap;
	return [fight, a, b];
}

void test('tapping hit after a jab lands chains into a three hit combo', () => {
	const [fight, , b] = faceOff(20);
	let best = 0;
	for (let i = 0; i < 90; i++) {
		stepFight(fight, [i % 6 === 0 ? press('attack') : IDLE, IDLE]);
		for (const event of fight.events) if (event.kind === 'hit') best = Math.max(best, event.combo);
	}
	assert.ok(best >= 3, `the longest combo was ${best}`);
	assert.ok(b.damage >= 16);
});

void test('down and special twirls and hits several times', () => {
	const [fight] = faceOff(14);
	let hits = 0;
	for (let i = 0; i < 90; i++) {
		stepFight(fight, [i < 3 ? press('down', 'special') : IDLE, IDLE]);
		hits += fight.events.filter((event) => event.kind === 'hit').length;
	}
	assert.ok(hits >= 3, `the twirl hit ${hits} times`);
});

void test('side and special swallows a guarding rival and spits them out', () => {
	const [fight, a, b] = faceOff();
	let swallowed = false;
	let spat = false;
	for (let i = 0; i < 120; i++) {
		stepFight(fight, [i < 3 ? press('right', 'special') : IDLE, press('down')]);
		swallowed ||= a.holding === 1 && b.heldBy === 0;
		spat ||= fight.events.some((event) => event.kind === 'spit');
	}
	assert.ok(swallowed);
	assert.ok(spat);
	assert.ok(b.damage > 0);
	assert.equal(a.holding, -1);
	assert.equal(b.heldBy, -1);
});

void test('hitting the swallower frees the one inside', () => {
	const fight = newFight('raccoon', 'beaver', 'frog');
	const a = fighter(fight, 0);
	const b = fighter(fight, 1);
	const c = fighter(fight, 2);
	a.x = 0;
	a.face = 1;
	b.x = 24;
	c.x = -20;
	c.face = 1;
	for (let i = 0; i < 20 && a.holding < 0; i++) {
		stepFight(fight, [i < 3 ? press('right', 'special') : IDLE, IDLE, IDLE]);
	}
	assert.equal(a.holding, 1);
	for (let i = 0; i < 12; i++) {
		stepFight(fight, [IDLE, IDLE, i === 0 ? press('attack') : IDLE]);
	}
	assert.equal(a.holding, -1);
	assert.equal(b.heldBy, -1);
});

void test('a falling ground pound cannot be hit', () => {
	const [fight, a] = faceOff(16);
	a.y = -40;
	a.grounded = false;
	a.move = 'pound';
	a.moveTick = 12;
	a.vy = 1;
	fighter(fight, 1).face = -1;
	stepFight(fight, [IDLE, press('up', 'attack')]);
	for (let i = 0; i < 8; i++) stepFight(fight, [IDLE, IDLE]);
	assert.equal(a.damage, 0);
});

void test('a powered twirl knocks out a fresh rival', () => {
	const [fight, a, b] = faceOff(14);
	a.powered = 200;
	for (let i = 0; i < 200 && b.lives === LIVES; i++) {
		stepFight(fight, [i < 3 ? press('down', 'special') : IDLE, IDLE]);
	}
	assert.equal(b.lives, LIVES - 1);
});
