import { readBoolean, readString } from '#lib/api/json.ts';

export type HostPaymentsStage = 'off' | 'not_started' | 'needs_details' | 'checking' | 'ready';

export interface HostPaymentsCopy {
	title: string;
	detail: string;
	action?: string;
}

const COPY: Record<HostPaymentsStage, HostPaymentsCopy> = {
	off: {
		title: 'Guest payments are off',
		detail: 'They are not on for your account yet.'
	},
	not_started: {
		title: 'Sign up to get paid',
		detail: 'It takes a few minutes. You need a US address and a US bank account.',
		action: 'Start sign-up'
	},
	needs_details: {
		title: 'Finish your sign-up',
		detail: 'Stripe still needs a few details from you.',
		action: 'Continue sign-up'
	},
	checking: {
		title: 'Stripe is checking your details',
		detail: 'There is nothing for you to do. Check back soon.'
	},
	ready: {
		title: 'You are ready to get paid',
		detail: 'Your sign-up is done.'
	}
};

const SIGN_UP_PROBLEMS: Record<string, string> = {
	payments_off: 'Guest payments are not on for your account yet.',
	email_needed: 'Add an email to your account first.',
	already_starting: 'Your sign-up is already starting. Try again in a minute.'
};

export function hostPaymentsStage(json: unknown): HostPaymentsStage {
	if (!readBoolean(json, 'guest_payments_on')) return 'off';
	const status = readString(json, 'status');
	switch (status) {
		case 'not_started':
		case 'ready':
			return status;
		case 'needs_details':
			return readBoolean(json, 'stripe_is_checking') ? 'checking' : status;
		default:
			throw new Error('unexpected payments status');
	}
}

export function signUpLink(json: unknown): string {
	const url = readString(json, 'url');
	if (!url.startsWith('https://')) throw new Error('unexpected sign-up address');
	return url;
}

export function hostPaymentsCopy(stage: HostPaymentsStage): HostPaymentsCopy {
	return COPY[stage];
}

export function signUpProblem(code: string | undefined): string {
	return SIGN_UP_PROBLEMS[code ?? ''] ?? 'We could not reach Stripe. Try again in a minute.';
}
