import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stayLine } from './stayLine.ts';

const plain = (text: string) => text.replace(/\s+/g, ' ');

void test('a conversation with no booking names the listing alone', () => {
	assert.equal(stayLine(undefined, 'Lake cabin'), 'Lake cabin');
});

void test('stay dates are read as calendar days, whatever the time zone', () => {
	const line = stayLine(
		{ bookingId: 'b', startsOn: '2026-11-28', endsOn: '2026-12-02', status: 'requested' },
		'Lake cabin'
	);
	assert.equal(plain(line), 'Nov 28 – Dec 2 · Lake cabin');
});
