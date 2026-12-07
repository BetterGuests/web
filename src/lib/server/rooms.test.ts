import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRooms } from './rooms.ts';

void test('a friend and a host find each other, and only the host can answer', () => {
	const rooms = createRooms();
	const room = rooms.open();
	assert.ok(room);
	assert.equal(rooms.answer(room.code, room.key, 'early'), false);
	assert.equal(rooms.join(room.code, 'offer'), 'ok');
	assert.equal(rooms.join(room.code, 'stranger'), 'full');
	assert.deepEqual(rooms.look(room.code, room.key), { offer: 'offer' });
	assert.deepEqual(rooms.look(room.code, null), { answer: null });
	assert.equal(rooms.answer(room.code, 'wrong', 'fake'), false);
	assert.equal(rooms.answer(room.code, room.key, 'answer'), true);
	assert.deepEqual(rooms.look(room.code, null), { answer: 'answer' });
});

void test('rooms close by themselves and there is a limit', () => {
	let time = 0;
	const rooms = createRooms(() => time);
	const first = rooms.open();
	assert.ok(first);
	let opened = 1;
	while (rooms.open()) opened++;
	assert.equal(opened, 500);
	time += 16 * 60 * 1000;
	assert.equal(rooms.join(first.code, 'offer'), 'missing');
	assert.ok(rooms.open());
});
