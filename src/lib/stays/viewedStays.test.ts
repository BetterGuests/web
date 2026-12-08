import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readViewed, rememberViewed, stayIdFromHref } from './viewedStays.ts';

function memory(initial?: string) {
	let value = initial ?? null;
	return {
		getItem: () => value,
		setItem: (_key: string, next: string) => {
			value = next;
		}
	};
}

void test('viewed stays are remembered once and read back', () => {
	const storage = memory();
	rememberViewed('a', storage);
	rememberViewed('b', storage);
	rememberViewed('a', storage);
	assert.deepEqual([...readViewed(storage)], ['b', 'a']);
});

void test('unreadable or odd storage reads as nothing viewed', () => {
	assert.equal(readViewed(memory('not json')).size, 0);
	assert.deepEqual([...readViewed(memory('["x",4,null]'))], ['x']);
	assert.equal(readViewed(undefined).size, 0);
});

void test('a stay id comes from its link', () => {
	assert.equal(stayIdFromHref('/stays/abc-123'), 'abc-123');
	assert.equal(stayIdFromHref('/stays/abc-123?dates=1'), 'abc-123');
	assert.equal(stayIdFromHref('/map'), null);
});
