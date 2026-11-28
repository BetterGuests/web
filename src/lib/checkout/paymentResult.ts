import type { CardError } from './types.ts';

export type PaymentResult =
	| 'processing'
	| 'success'
	| 'charged'
	| 'delayed'
	| 'declined'
	| 'insufficient'
	| 'expired'
	| 'authentication'
	| 'offline'
	| 'failed';

export interface ResultCopy {
	readonly title: string;
	readonly body: string;
	readonly primary?: string;
	readonly secondary?: string;
}

export const RESULT_COPY: Readonly<Record<PaymentResult, ResultCopy>> = {
	processing: {
		title: 'Processing payment',
		body: 'Hang tight. Do not close or refresh this page.'
	},
	success: {
		title: 'Request sent',
		body: 'Your payment is on hold. You are charged only if your host approves.',
		primary: 'See your request'
	},
	charged: {
		title: 'Payment successful',
		body: 'Your host approved and your card was charged. You are booked.',
		primary: 'See your stay',
		secondary: 'Close'
	},
	delayed: {
		title: 'Still processing',
		body: 'Your bank is taking longer than usual. We will update your request when it answers.',
		primary: 'See your request'
	},
	declined: {
		title: 'Card declined',
		body: 'Your bank said no to this card. Try a different card, or call your bank.',
		primary: 'Try another card',
		secondary: 'Back to the stay'
	},
	insufficient: {
		title: 'Not enough funds',
		body: 'This card does not have enough money. Try a different card.',
		primary: 'Try another card',
		secondary: 'Back to the stay'
	},
	expired: {
		title: 'Card expired',
		body: 'This card has expired. Try a different card.',
		primary: 'Try another card',
		secondary: 'Back to the stay'
	},
	authentication: {
		title: 'We could not confirm it is you',
		body: 'Your bank needs to approve this payment. Try again and finish the check.',
		primary: 'Try again',
		secondary: 'Back to the stay'
	},
	offline: {
		title: 'No connection',
		body: 'We could not reach the payment service. Check your internet and try again.',
		primary: 'Try again',
		secondary: 'Back to the stay'
	},
	failed: {
		title: 'Payment did not go through',
		body: 'Nothing was charged. Please try again.',
		primary: 'Try again',
		secondary: 'Back to the stay'
	}
};

const BY_CODE: Readonly<Record<string, PaymentResult>> = {
	insufficient_funds: 'insufficient',
	expired_card: 'expired',
	card_declined: 'declined',
	generic_decline: 'declined',
	do_not_honor: 'declined',
	authentication_required: 'authentication',
	payment_intent_authentication_failure: 'authentication'
};

export function resultForError(error: CardError): PaymentResult | null {
	if (error.type === 'validation_error') return null;
	if (error.type === 'api_connection_error') return 'offline';
	const specific = error.decline_code ? BY_CODE[error.decline_code] : undefined;
	const general = error.code ? BY_CODE[error.code] : undefined;
	if (specific) return specific;
	if (general) return general;
	return error.decline_code ? 'declined' : 'failed';
}

export function resultForStatus(status: string): PaymentResult {
	if (status === 'succeeded' || status === 'requires_capture') return 'success';
	if (status === 'processing') return 'delayed';
	if (status === 'requires_action') return 'authentication';
	return 'failed';
}
