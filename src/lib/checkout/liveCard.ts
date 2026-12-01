import type { PaymentIntentResult } from '@stripe/stripe-js';

/**
 * The live card drawing is built only from what Stripe's card fields report as
 * the guest types: the card brand, which field has focus, and whether each field
 * is empty or complete. Stripe never gives the page the digits, the expiry or
 * the CVC, so nothing here can hold them. The name is the guest's own field.
 */
export type CardField = 'number' | 'expiry' | 'cvc' | 'name';

export interface FieldState {
	readonly empty: boolean;
	readonly complete: boolean;
}

export interface LiveCardState {
	readonly brand: string;
	readonly focus: CardField | null;
	readonly number: FieldState;
	readonly expiry: FieldState;
	readonly cvc: FieldState;
	readonly name: string;
}

const BLANK: FieldState = { empty: true, complete: false };

export const EMPTY_LIVE_CARD: LiveCardState = {
	brand: 'unknown',
	focus: null,
	number: BLANK,
	expiry: BLANK,
	cvc: BLANK,
	name: ''
};

const BRAND_NAMES: Readonly<Record<string, string>> = {
	visa: 'VISA',
	mastercard: 'Mastercard',
	amex: 'AMEX',
	discover: 'Discover',
	diners: 'Diners Club',
	jcb: 'JCB',
	unionpay: 'UnionPay'
};

export function brandName(brand: string): string {
	return BRAND_NAMES[brand] ?? '';
}

/** A Stripe card field `change` event, reduced to what the drawing reads. */
export interface StripeFieldChange {
	readonly empty: boolean;
	readonly complete: boolean;
	readonly brand?: string;
}

export function afterFieldChange(
	state: LiveCardState,
	field: Exclude<CardField, 'name'>,
	change: StripeFieldChange
): LiveCardState {
	const next = { ...state, [field]: { empty: change.empty, complete: change.complete } };
	return field === 'number' ? { ...next, brand: change.brand ?? 'unknown' } : next;
}

/** American Express prints 15 digits in 4-6-5 groups; the rest print 16 in fours. */
export function numberGroups(brand: string): number[] {
	return brand === 'amex' ? [4, 6, 5] : [4, 4, 4, 4];
}

export type SlotLook = 'placeholder' | 'typing' | 'done';

/** How the number row looks: placeholder #, then dots while typing, then done. */
export function numberLook(state: LiveCardState): SlotLook {
	if (state.number.complete) return 'done';
	return state.number.empty ? 'placeholder' : 'typing';
}

export function expiryText(state: LiveCardState): string {
	if (state.expiry.empty) return 'MM/YY';
	return state.expiry.complete ? '••/••' : '••/__';
}

export function holderText(state: LiveCardState): string {
	return state.name.trim().toUpperCase() || 'NAME ON CARD';
}

export function readyToPay(state: LiveCardState): boolean {
	return (
		state.number.complete &&
		state.expiry.complete &&
		state.cvc.complete &&
		state.name.trim().length >= 2
	);
}

/** Pays a PaymentIntent with the card typed into Stripe's fields. */
export type CardConfirm = (clientSecret: string) => Promise<PaymentIntentResult>;
