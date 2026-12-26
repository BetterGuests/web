import { isRecord, readArray, readNumber, readString } from '../api/json.ts';

export type GuestTier = 'new' | 'good' | 'great' | 'top';

export interface DiscountTier {
	readonly tier: GuestTier;
	readonly label: string;
	readonly percent: number;
}

export interface DiscountTiers {
	readonly tiers: readonly DiscountTier[];
	readonly maxPercent: number;
}

export interface DiscountFields {
	readonly guestTier?: string;
	readonly discountPercent?: number;
	readonly discountCents?: number;
}

export interface DiscountRow {
	readonly label: string;
	readonly amount: string;
}

export const TIER_ORDER: readonly GuestTier[] = ['new', 'good', 'great', 'top'];

const TIER_NAMES: Record<GuestTier, string> = {
	new: 'New guest',
	good: 'Good guest',
	great: 'Great guest',
	top: 'Top guest'
};

export const DISCOUNT_FALLBACK_MAX = 100;

const WHOLE_NUMBER = /^\d+$/;

function isTier(value: string): value is GuestTier {
	return TIER_ORDER.some((tier) => tier === value);
}

export function parseDiscountTiers(raw: unknown): DiscountTiers {
	const found = readArray(raw, 'tiers').flatMap((entry) => {
		const tier = readString(entry, 'tier');
		if (!isTier(tier)) return [];
		return [
			{
				tier,
				label: readString(entry, 'label', tierName(tier)),
				percent: readNumber(entry, 'percent')
			}
		];
	});
	const tiers = TIER_ORDER.flatMap((tier) => found.filter((entry) => entry.tier === tier));
	return { tiers, maxPercent: readNumber(raw, 'max_percent', DISCOUNT_FALLBACK_MAX) };
}

export function tierName(tier: string): string {
	return isTier(tier) ? TIER_NAMES[tier] : '';
}

export function percentValue(input: string): number | null {
	const text = input.trim();
	if (!WHOLE_NUMBER.test(text)) return null;
	return Number(text);
}

export function discountsProblem(inputs: readonly string[], maxPercent: number): string {
	const invalid = inputs.some((input) => {
		const percent = percentValue(input);
		return percent === null || percent > maxPercent;
	});
	return invalid ? `Enter whole numbers from 0 to ${maxPercent}.` : '';
}

export function discountsBody(
	tiers: readonly DiscountTier[],
	inputs: readonly string[]
): { tiers: { tier: GuestTier; percent: number }[] } {
	return {
		tiers: tiers.map((entry, index) => ({
			tier: entry.tier,
			percent: percentValue(inputs[index] ?? '') ?? 0
		}))
	};
}

export function discountLabel(guestTier: string | undefined, percent: number): string {
	const name = tierName(guestTier ?? '');
	return `${name ? `${name} discount` : 'Guest discount'} (${percent}%)`;
}

export function discountRow(
	fields: DiscountFields,
	money: (cents: number) => string
): DiscountRow | null {
	const { discountPercent = 0, discountCents = 0, guestTier } = fields;
	if (discountPercent <= 0 || discountCents <= 0) return null;
	return {
		label: discountLabel(guestTier, discountPercent),
		amount: `-${money(discountCents)}`
	};
}

export function givenDiscount(fields: DiscountFields, money: (cents: number) => string): string {
	const { discountPercent = 0, discountCents = 0 } = fields;
	if (discountPercent <= 0 || discountCents <= 0) return '';
	return `${discountPercent}% off, ${money(discountCents)}`;
}

export function parseGuestDiscounts(body: unknown): Record<string, number> {
	const raw = isRecord(body) && isRecord(body.discounts) ? body.discounts : {};
	const percents: Record<string, number> = {};
	for (const [listingId, percent] of Object.entries(raw)) {
		if (typeof percent === 'number' && percent > 0) percents[listingId] = percent;
	}
	return percents;
}
