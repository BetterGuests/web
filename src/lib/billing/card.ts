import { readString } from '../api/json.ts';

export interface SavedCard {
	brand: string;
	last4: string;
	expMonth: number;
	expYear: number;
}

export interface HostCard extends SavedCard {
	id: string;
	isDefault: boolean;
}

export const USE_DEFAULT = 'default';

const BRAND_NAMES: Record<string, string> = {
	visa: 'Visa',
	mastercard: 'Mastercard',
	amex: 'American Express',
	discover: 'Discover',
	diners: 'Diners Club',
	jcb: 'JCB',
	unionpay: 'UnionPay'
};

export function cardLabel(card: SavedCard): string {
	const brand = BRAND_NAMES[card.brand] ?? 'Card';
	return `${brand} ending ${card.last4}`;
}

export function cardExpiry(card: SavedCard): string {
	const year = String(card.expYear % 100).padStart(2, '0');
	return `${String(card.expMonth).padStart(2, '0')}/${year}`;
}

export function isExpired(card: SavedCard, now: Date): boolean {
	return now >= new Date(card.expYear, card.expMonth, 1);
}

export function listingCardOptions(cards: readonly HostCard[]): { value: string; label: string }[] {
	const main = cards.find((card) => card.isDefault);
	return [
		{ value: USE_DEFAULT, label: main ? `Default (${cardLabel(main)})` : 'Default card' },
		...cards.map((card) => ({ value: card.id, label: `${cardLabel(card)}, ${cardExpiry(card)}` }))
	];
}

export function listingsPaidWith(
	listingCards: Readonly<Record<string, string>>,
	cardId: string
): number {
	return Object.values(listingCards).filter((id) => id === cardId).length;
}

export function cardForListing(
	billing: {
		card: SavedCard | null;
		cards: readonly HostCard[];
		listingCards: Readonly<Record<string, string>>;
	},
	listingId: string
): SavedCard | null {
	const chosen = billing.listingCards[listingId];
	return billing.cards.find((card) => card.id === chosen) ?? billing.card;
}

const CARD_REFUSAL_CODES = ['card_required', 'card_declined'];

export function needsNewCard(billing: { hasCard: boolean; onHold: boolean }): boolean {
	return !billing.hasCard || billing.onHold;
}

export function isCardRefusal(error: unknown): boolean {
	return CARD_REFUSAL_CODES.includes(readString(error, 'code'));
}
