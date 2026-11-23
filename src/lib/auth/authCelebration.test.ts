import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	MARKER_LIFETIME_MS,
	NEW_ACCOUNT_WINDOW_MS,
	claimCelebration,
	markAuthAttempt
} from '#lib/auth/authCelebration.ts';

const NOW = 1_700_000_000_000;

function memoryStorage() {
	const data = new Map<string, string>();
	return {
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => void data.set(key, value),
		removeItem: (key: string) => void data.delete(key),
		size: () => data.size
	};
}

void test('no celebration without a sign-in attempt', () => {
	const storage = memoryStorage();
	assert.equal(claimCelebration({ createdAt: new Date(NOW) }, storage, NOW), null);
});

void test('a brand new account after an attempt gets fireworks', () => {
	const storage = memoryStorage();
	markAuthAttempt(storage, NOW);
	const user = { createdAt: new Date(NOW - 30_000) };
	assert.equal(claimCelebration(user, storage, NOW + 5_000), 'new');
});

void test('an older account after an attempt gets confetti', () => {
	const storage = memoryStorage();
	markAuthAttempt(storage, NOW);
	const user = { createdAt: new Date(NOW - NEW_ACCOUNT_WINDOW_MS - 1) };
	assert.equal(claimCelebration(user, storage, NOW + 5_000), 'back');
});

void test('the celebration is claimed only once', () => {
	const storage = memoryStorage();
	markAuthAttempt(storage, NOW);
	const user = { createdAt: new Date(NOW - 1_000) };
	assert.equal(claimCelebration(user, storage, NOW), 'new');
	assert.equal(claimCelebration(user, storage, NOW), null);
	assert.equal(storage.size(), 0);
});

void test('a stale attempt is discarded without a celebration', () => {
	const storage = memoryStorage();
	markAuthAttempt(storage, NOW);
	const user = { createdAt: new Date(NOW) };
	assert.equal(claimCelebration(user, storage, NOW + MARKER_LIFETIME_MS + 1), null);
	assert.equal(storage.size(), 0);
});

void test('a user without a creation date counts as returning', () => {
	const storage = memoryStorage();
	markAuthAttempt(storage, NOW);
	assert.equal(claimCelebration({}, storage, NOW), 'back');
});

void test('missing storage never throws', () => {
	assert.equal(claimCelebration({ createdAt: new Date(NOW) }, null, NOW), null);
	assert.doesNotThrow(() => {
		markAuthAttempt(null, NOW);
	});
});
