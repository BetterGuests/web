import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readOnboardingSeen, saveOnboardingSeen } from './idOnboarding.ts';

function withStorage(storage: Partial<Storage> | undefined, run: () => void) {
	const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
	if (storage)
		Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
	else Reflect.deleteProperty(globalThis, 'localStorage');
	try {
		run();
	} finally {
		if (original) Object.defineProperty(globalThis, 'localStorage', original);
		else Reflect.deleteProperty(globalThis, 'localStorage');
	}
}

void test('the tour is unseen until saved, then seen', () => {
	const store = new Map<string, string>();
	withStorage(
		{
			getItem: (key) => store.get(key) ?? null,
			setItem: (key, value) => {
				store.set(key, value);
			}
		},
		() => {
			assert.equal(readOnboardingSeen(), false);
			saveOnboardingSeen();
			assert.equal(readOnboardingSeen(), true);
		}
	);
});

void test('unexpected stored values count as unseen', () => {
	withStorage({ getItem: () => 'maybe' }, () => {
		assert.equal(readOnboardingSeen(), false);
	});
});

void test('blocked storage stays unseen and never throws', () => {
	const blocked = () => {
		throw new Error('SecurityError');
	};
	withStorage({ getItem: blocked, setItem: blocked }, () => {
		assert.equal(readOnboardingSeen(), false);
		assert.doesNotThrow(() => {
			saveOnboardingSeen();
		});
	});
});

void test('missing localStorage never throws', () => {
	withStorage(undefined, () => {
		assert.equal(readOnboardingSeen(), false);
		assert.doesNotThrow(() => {
			saveOnboardingSeen();
		});
	});
});
