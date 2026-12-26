import { readArray, readOptionalNumber, readOptionalString, readString } from '#lib/api/json.ts';
import { formatMoment } from '#lib/trips/trips.ts';

const STATES = [
	'scheduled',
	'preparing',
	'clearing',
	'paused',
	'fix_bank',
	'fix_account',
	'checking',
	'sent',
	'paid'
] as const;

export type HostPayoutState = (typeof STATES)[number];

export interface HostPayout {
	readonly bookingId: string;
	readonly listingTitle: string;
	readonly startsOn: string;
	readonly endsOn: string;
	readonly timeZone: string;
	readonly stayCents: number;
	readonly feeCents: number;
	readonly payoutCents: number;
	readonly currency: string;
	readonly state: HostPayoutState;
	readonly dueAt: string;
	readonly sentAt?: string;
	readonly paidAt?: string;
}

export interface HostPayoutCopy {
	readonly headline: string;
	readonly detail: string;
	readonly action?: string;
}

function required(json: unknown, key: string): string {
	const value = readString(json, key);
	if (!value) throw new Error(`the payout has no ${key}`);
	return value;
}

function cents(json: unknown, key: string): number {
	const value = readOptionalNumber(json, key);
	if (value === undefined) throw new Error(`the payout has no ${key}`);
	return value;
}

export function toHostPayout(json: unknown): HostPayout {
	const state = STATES.find((known) => known === readString(json, 'state'));
	if (!state) throw new Error('unexpected payout state');
	return {
		bookingId: required(json, 'booking_id'),
		listingTitle: readString(json, 'listing_title'),
		startsOn: required(json, 'starts_on'),
		endsOn: required(json, 'ends_on'),
		timeZone: required(json, 'time_zone'),
		stayCents: cents(json, 'stay_cents'),
		feeCents: cents(json, 'fee_cents'),
		payoutCents: cents(json, 'payout_cents'),
		currency: required(json, 'currency'),
		state,
		dueAt: required(json, 'due_at'),
		sentAt: readOptionalString(json, 'sent_at'),
		paidAt: readOptionalString(json, 'paid_at')
	};
}

export function toHostPayouts(json: unknown): HostPayout[] {
	return readArray(json, 'payouts').map(toHostPayout);
}

export function hostPayoutCopy(payout: HostPayout, amount: string): HostPayoutCopy {
	const at = (iso: string | undefined) => formatMoment(iso ?? '', payout.timeZone);
	switch (payout.state) {
		case 'scheduled':
			return {
				headline: `We will send you ${amount}`,
				detail: `On ${at(payout.dueAt)}, 24 hours after check-in.`
			};
		case 'preparing':
			return { headline: `We are sending you ${amount}`, detail: 'It goes out soon.' };
		case 'clearing':
			return {
				headline: `${amount} is clearing`,
				detail:
					'After a last-minute booking, the guest’s money takes about two business days to clear. Then we send yours.'
			};
		case 'paused':
			return {
				headline: `${amount} is on hold`,
				detail:
					'We are looking into a problem with this stay. We will send it once that is settled.'
			};
		case 'fix_bank':
			return {
				headline: 'Fix your bank details',
				detail: `We could not send ${amount} to your bank. Update your bank details and we will send it.`,
				action: 'Update bank details'
			};
		case 'fix_account':
			return {
				headline: 'Stripe needs something from you',
				detail: `We cannot send ${amount} until you finish with Stripe.`,
				action: 'Continue with Stripe'
			};
		case 'checking':
			return {
				headline: `We are checking on ${amount}`,
				detail: 'It is still owed to you. There is nothing for you to do.'
			};
		case 'sent':
			return {
				headline: `${amount} is on its way`,
				detail: `Sent to your bank ${at(payout.sentAt)}. It can take a few days to show up.`
			};
		case 'paid':
			return { headline: `${amount} paid`, detail: `It reached your bank ${at(payout.paidAt)}.` };
	}
}
