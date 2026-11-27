import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { trackConversion, trackConversionOnce } from './conversions.ts';

const sent: unknown[][] = [];
const stored = new Map<string, string>();
const globals = globalThis as unknown as Record<string, unknown>;

beforeEach(() => {
	sent.length = 0;
	stored.clear();
	globals.window = { visitors: { track: (...args: unknown[]) => sent.push(args) } };
	globals.localStorage = {
		getItem: (key: string) => stored.get(key) ?? null,
		setItem: (key: string, value: string) => stored.set(key, value)
	};
});

void test('sends only the event name', () => {
	trackConversion('booking_requested');
	assert.deepEqual(sent, [['booking_requested']]);
});

void test('does nothing when the tracker is blocked', () => {
	globals.window = {};
	assert.doesNotThrow(() => {
		trackConversion('listing_published');
	});
});

void test('a failing tracker never breaks the page', () => {
	globals.window = {
		visitors: {
			track: () => {
				throw new Error('blocked');
			}
		}
	};
	assert.doesNotThrow(() => {
		trackConversion('listing_published');
	});
});

void test('counts a repeat signup once per browser', () => {
	trackConversionOnce('waitlist_joined');
	trackConversionOnce('waitlist_joined');
	assert.equal(sent.length, 1);
});

void test('a blocked tracker does not mark the signup as counted', () => {
	globals.window = {};
	trackConversionOnce('waitlist_joined');
	assert.equal(stored.size, 0);
});
