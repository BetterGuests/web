import { describe, expect, it } from 'vitest';
import { parseGuestDiscounts } from './guestDiscounts.svelte.ts';

describe('parseGuestDiscounts', () => {
	it('keeps positive percents by listing id', () => {
		expect(parseGuestDiscounts({ discounts: { a: 10, b: 0, c: 'x' } })).toEqual({ a: 10 });
	});

	it('returns nothing for an unexpected body', () => {
		expect(parseGuestDiscounts(null)).toEqual({});
		expect(parseGuestDiscounts({ discounts: [] })).toEqual({});
	});
});
