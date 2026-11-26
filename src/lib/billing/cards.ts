import { readArray, readBoolean, readField, readNumber, readString } from '#lib/api/json.ts';

export interface BillingDetails {
	name: string;
	line1: string;
	line2: string;
	city: string;
	state: string;
	postalCode: string;
	country: string;
}

export interface SavedCard {
	id: string;
	brand: string;
	last4: string;
	expMonth: number;
	expYear: number;
	funding: string;
	wallet: string;
	billing: BillingDetails;
	artUrl?: string;
	bankName?: string;
	color?: string;
}

export interface Wallet {
	cards: SavedCard[];
	artAvailable: boolean;
}

const BRAND_NAMES: Record<string, string> = {
	amex: 'American Express',
	cartes_bancaires: 'Cartes Bancaires',
	diners: 'Diners Club',
	discover: 'Discover',
	eftpos_au: 'eftpos',
	jcb: 'JCB',
	link: 'Link',
	mastercard: 'Mastercard',
	unionpay: 'UnionPay',
	visa: 'Visa'
};

const FUNDING_NAMES: Record<string, string> = {
	credit: 'Credit',
	debit: 'Debit',
	prepaid: 'Prepaid'
};

const WALLET_NAMES: Record<string, string> = {
	apple_pay: 'Apple Pay',
	google_pay: 'Google Pay',
	samsung_pay: 'Samsung Pay',
	link: 'Link'
};

function parseBilling(raw: unknown): BillingDetails {
	return {
		name: readString(raw, 'name'),
		line1: readString(raw, 'line1'),
		line2: readString(raw, 'line2'),
		city: readString(raw, 'city'),
		state: readString(raw, 'state'),
		postalCode: readString(raw, 'postal_code'),
		country: readString(raw, 'country')
	};
}

export function parseSavedCards(raw: unknown): SavedCard[] {
	return readArray(raw, 'cards')
		.map((card) => ({
			id: readString(card, 'id'),
			brand: readString(card, 'brand'),
			last4: readString(card, 'last4'),
			expMonth: readNumber(card, 'exp_month'),
			expYear: readNumber(card, 'exp_year'),
			funding: readString(card, 'funding'),
			wallet: readString(card, 'wallet'),
			billing: parseBilling(readField(card, 'billing')),
			artUrl: secureUrl(readString(card, 'art_url')),
			bankName: readString(card, 'bank_name'),
			color: readString(card, 'color')
		}))
		.filter((card) => card.id !== '');
}

function secureUrl(url: string): string {
	return url.startsWith('https://') ? url : '';
}

export function parseWallet(raw: unknown): Wallet {
	return { cards: parseSavedCards(raw), artAvailable: readBoolean(raw, 'art_available') };
}

export function brandName(brand: string): string {
	return BRAND_NAMES[brand] ?? 'Card';
}

export function cardTitle(card: Pick<SavedCard, 'brand' | 'bankName'>): string {
	return card.bankName?.length ? card.bankName : brandName(card.brand);
}

export function brandKey(brand: string): string {
	return brand in BRAND_NAMES ? brand : 'unknown';
}

export function fundingName(funding: string): string {
	return FUNDING_NAMES[funding] ?? '';
}

export function walletName(wallet: string): string {
	return WALLET_NAMES[wallet] ?? '';
}

export function expiryLabel(card: Pick<SavedCard, 'expMonth' | 'expYear'>): string {
	const month = String(card.expMonth).padStart(2, '0');
	const year = String(card.expYear % 100).padStart(2, '0');
	return `${month}/${year}`;
}

export function isExpired(card: Pick<SavedCard, 'expMonth' | 'expYear'>, now: Date): boolean {
	const firstInvalidMoment = new Date(card.expYear, card.expMonth, 1);
	return now >= firstInvalidMoment;
}

export function addressLines(billing: BillingDetails): string[] {
	const region = [billing.state, billing.postalCode].filter(Boolean).join(' ');
	const locality = [billing.city, region].filter(Boolean).join(', ');
	return [billing.line1, billing.line2, locality, countryName(billing.country)].filter(Boolean);
}

function countryName(code: string): string {
	if (!/^[A-Z]{2}$/.test(code)) return code;
	return new Intl.DisplayNames(['en-US'], { type: 'region' }).of(code) ?? code;
}
