import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	MAX_GUESS,
	createRollback,
	fingerprint,
	packPad,
	readPacket,
	unpackPad,
	type Packet
} from './rollback.ts';
import { packPads, readRecording, replay } from './replay.ts';
import { emptyPad, newFight, type Pad } from './rules.ts';

function seeded(seed: number): () => number {
	return () => {
		seed = (seed * 1664525 + 1013904223) % 4294967296;
		return seed / 4294967296;
	};
}

/** Two games joined by a pretend connection that delays, reorders and drops packets. */
function playOnline(options: {
	delay: number;
	jitter: number;
	loss: number;
	seed: number;
	ticks?: number;
}) {
	const ticks = options.ticks ?? 3000;
	const random = seeded(options.seed);
	const mail: { at: number; to: 0 | 1; packet: Packet }[] = [];
	let now = 0;
	const player = (me: 0 | 1) =>
		createRollback({
			fight: newFight('otter', 'goose'),
			match: 1,
			me,
			send: (packet) => {
				if (random() < options.loss) return;
				const at = now + options.delay + Math.floor(random() * options.jitter);
				mail.push({ at, to: me === 0 ? 1 : 0, packet: structuredClone(packet) });
			}
		});
	const games = [player(0), player(1)] as const;
	const pads: [Pad, Pad] = [emptyPad(), emptyPad()];
	let waits = 0;
	for (; now < ticks; now++) {
		for (const me of [0, 1] as const) {
			for (let i = mail.length - 1; i >= 0; i--) {
				const letter = mail[i];
				if (letter?.to !== me || letter.at > now) continue;
				mail.splice(i, 1);
				games[me].receive(letter.packet);
			}
			// Stop pressing near the end, so both sides finish on the same buttons.
			if (now > ticks - 200) pads[me] = emptyPad();
			else if (random() < 0.15) pads[me] = unpackPad(Math.floor(random() * 128));
			if (games[me].advance(pads[me]).waiting) waits++;
		}
	}
	return { games, waits };
}

void test('both games agree after a laggy, lossy match', () => {
	for (let seed = 1; seed <= 12; seed++) {
		const { games } = playOnline({ delay: 4, jitter: 4, loss: 0.1, seed });
		assert.equal(games[0].broken, false);
		assert.equal(games[1].broken, false);
		assert.ok(games[0].rewinds > 20);
		assert.ok(Math.abs(games[0].fight.tick - games[1].fight.tick) <= MAX_GUESS);
		assert.deepEqual(
			games[0].fight.fighters.map((f) => f.lives),
			games[1].fight.fighters.map((f) => f.lives)
		);
	}
});

void test('a normal connection never makes the game wait', () => {
	const { waits } = playOnline({ delay: 4, jitter: 2, loss: 0.02, seed: 5 });
	assert.ok(waits < 30, `waited ${waits} ticks`);
});

void test('the game waits when the friend goes quiet', () => {
	const game = createRollback({
		fight: newFight('bear', 'frog'),
		match: 1,
		me: 0,
		send: () => undefined
	});
	for (let i = 0; i < 100; i++) game.advance(emptyPad());
	assert.ok(game.fight.tick <= MAX_GUESS + 3);
});

void test('a fight that differs has a different fingerprint', () => {
	const a = newFight('bear', 'frog');
	const b = newFight('bear', 'frog');
	assert.equal(fingerprint(a), fingerprint(b));
	const first = b.fighters[0];
	assert.ok(first);
	first.x += 0.01;
	assert.notEqual(fingerprint(a), fingerprint(b));
});

void test('buttons survive packing and bad packets are refused', () => {
	for (let bits = 0; bits < 128; bits++) assert.equal(packPad(unpackPad(bits)), bits);
	const good = { match: 1, from: 0, pads: [3], got: 0, tick: 1, lead: 0, check: [-1, 0] };
	assert.ok(readPacket(good));
	for (const bad of [
		null,
		'x',
		{},
		{ ...good, pads: [999] },
		{ ...good, pads: Array<number>(5000).fill(0) },
		{ ...good, tick: NaN },
		{ ...good, check: 'no' }
	]) {
		assert.equal(readPacket(bad), null);
	}
});

void test('both players record the same match and a replay finds the same winner', () => {
	let finished = 0;
	for (let seed = 1; seed <= 12; seed++) {
		const { games } = playOnline({ delay: 3, jitter: 3, loss: 0.05, seed, ticks: 9000 });
		const { recording, winner } = games[0];
		if (!recording) continue;
		finished++;
		assert.deepEqual(recording, games[1].recording);
		const pads = recording.map(packPads);
		const read = readRecording(
			JSON.parse(JSON.stringify({ match: 1, fighters: ['otter', 'goose'], pads }))
		);
		assert.ok(read);
		assert.notEqual(winner, null);
		assert.equal(replay(read), winner);
	}
	assert.ok(finished >= 6, `only ${finished} matches finished`);
	assert.equal(
		readRecording({ match: 1, fighters: ['otter', 'toString'], pads: ['  ', '  '] }),
		null
	);
	assert.equal(readRecording({ match: 1, fighters: ['otter', 'goose'], pads: ['  ', ' '] }), null);
});
