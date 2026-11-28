import assert from 'node:assert/strict';
import { test } from 'node:test';
import { claimIdResume, rememberIdResume } from './resumeIdCheck.ts';

const START = 1_000_000;
const ONE_MINUTE_MS = 60_000;
const ONE_HOUR_MS = 60 * ONE_MINUTE_MS;

function memoryStore() {
	const values = new Map<string, string>();
	return {
		getItem: (key: string) => values.get(key) ?? null,
		setItem: (key: string, value: string) => void values.set(key, value),
		removeItem: (key: string) => void values.delete(key)
	};
}

void test('an ID check wanted before a social login resumes once after it', () => {
	const store = memoryStore();
	rememberIdResume(true, store, START);
	assert.equal(claimIdResume(store, START + ONE_MINUTE_MS), true);
	assert.equal(claimIdResume(store, START + ONE_MINUTE_MS), false);
});

void test('a plain login clears an earlier abandoned ID check', () => {
	const store = memoryStore();
	rememberIdResume(true, store, START);
	rememberIdResume(false, store, START + ONE_MINUTE_MS);
	assert.equal(claimIdResume(store, START + ONE_MINUTE_MS), false);
});

void test('an old abandoned ID check does not resume', () => {
	const store = memoryStore();
	rememberIdResume(true, store, START);
	assert.equal(claimIdResume(store, START + ONE_HOUR_MS), false);
});

void test('missing or blocked storage never resumes or throws', () => {
	const blocked = {
		getItem: () => {
			throw new Error('blocked');
		},
		setItem: () => {
			throw new Error('blocked');
		},
		removeItem: () => {
			throw new Error('blocked');
		}
	};
	assert.doesNotThrow(() => {
		rememberIdResume(true, blocked, START);
	});
	assert.equal(claimIdResume(blocked, START), false);
	assert.equal(claimIdResume(undefined, START), false);
});
