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
		stepFight(fight, [i % 30 === 0 ? press('attack') : IDLE, IDLE]);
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
