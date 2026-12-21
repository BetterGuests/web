export const PAYMENTS_STATES = [
	'not_started',
	'in_progress',
	'ready_to_sign',
	'in_review',
	'needs_attention',
	'ready',
	'declined',
	'deactivated'
] as const;

export type PaymentsState = (typeof PAYMENTS_STATES)[number];

export interface PaymentsCopy {
	readonly title: string;
	readonly detail: string;
	readonly action: string | null;
}

const COPY: Record<PaymentsState, PaymentsCopy> = {
	not_started: {
		title: 'Take direct bookings',
		detail:
			'Set up payouts so guests can book and pay you directly. It takes about ten minutes, right here.',
		action: 'Set up payouts'
	},
	in_progress: {
		title: 'Finish setting up payouts',
		detail: 'You started the form. Pick up where you left off.',
		action: 'Continue setup'
	},
	ready_to_sign: {
		title: 'Sign your payouts agreement',
		detail:
			'Your details are in. Sign the agreement with our payments partner, Talus, and we start the review.',
		action: 'Sign agreement'
	},
	in_review: {
		title: 'Payouts are being reviewed',
		detail: 'Our payments partner is checking your details. This usually takes a business day.',
		action: null
	},
	needs_attention: {
		title: 'Payouts need a fix',
		detail: 'Our payments partner needs more from you before payouts can start.',
		action: 'Fix details'
	},
	ready: {
		title: 'Payouts are ready',
		detail: 'Guests can book and pay you directly.',
		action: null
	},
	declined: {
		title: 'Payouts were declined',
		detail: 'Our payments partner could not approve this account. Email us and we will help.',
		action: null
	},
	deactivated: {
		title: 'Payouts are switched off',
		detail: 'This payments account was closed. Email us to set it up again.',
		action: null
	}
};

export function paymentsState(raw: string): PaymentsState {
	return (PAYMENTS_STATES as readonly string[]).includes(raw)
		? (raw as PaymentsState)
		: 'not_started';
}

export function paymentsCopy(state: PaymentsState): PaymentsCopy {
	return COPY[state];
}
