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
		body: 'Don’t close or refresh this page.'
	},
	success: {
		title: 'Request sent',
		body: 'Payment on hold. Charged only if your host approves.',
		primary: 'See your request'
	},
	charged: {
		title: 'Payment successful',
		body: 'Your card was charged. You are booked.',
		primary: 'See your stay',
		secondary: 'Close'
	},
	delayed: {
		title: 'Still processing',
		body: 'Waiting for your bank.',
		primary: 'See your request'
	},
	declined: {
		title: 'Card declined',
		body: 'Try another card, or call your bank.',
		primary: 'Try another card',
		secondary: 'Back to the stay'
	},
	insufficient: {
		title: 'Not enough funds',
		body: 'Try a different card.',
		primary: 'Try another card',
		secondary: 'Back to the stay'
	},
	expired: {
		title: 'Card expired',
		body: 'Try a different card.',
		primary: 'Try another card',
		secondary: 'Back to the stay'
	},
	authentication: {
		title: 'Bank approval needed',
		body: 'Try again and finish your bank’s check.',
		primary: 'Try again',
		secondary: 'Back to the stay'
	},
	offline: {
		title: 'No connection',
		body: 'Check your connection and try again.',
		primary: 'Try again',
		secondary: 'Back to the stay'
	},
	failed: {
		title: 'Payment did not go through',
		body: 'Nothing was charged.',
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
