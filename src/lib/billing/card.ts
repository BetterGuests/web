export interface SavedCard {
	brand: string;
	last4: string;
	expMonth: number;
	expYear: number;
}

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
