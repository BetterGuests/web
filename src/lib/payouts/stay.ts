import { readField, readNumber, readString } from '#lib/api/json.ts';

export interface StayPayout {
	readonly currency: string;
	readonly state: string;
	readonly reviewEndsOn: string;
	readonly stayCents: number;
	readonly refundedCents: number;
	readonly feeCents: number;
	readonly cashbackCents: number;
	readonly payoutCents: number;
}

export interface PayoutLineItem {
	readonly label: string;
	readonly amount: string;
}

export function readStayPayout(raw: unknown): StayPayout | null {
	const payout = readField(raw, 'payout');
	if (!payout) return null;
	return {
		currency: readString(payout, 'currency', 'usd'),
		state: readString(payout, 'state'),
		reviewEndsOn: readString(payout, 'review_ends_on'),
		stayCents: readNumber(payout, 'stay_cents'),
		refundedCents: readNumber(payout, 'refunded_cents'),
		feeCents: readNumber(payout, 'fee_cents'),
		cashbackCents: readNumber(payout, 'cashback_cents'),
		payoutCents: readNumber(payout, 'payout_cents')
	};
}

export function payoutLines(
	payout: StayPayout,
	money: (cents: number) => string
): PayoutLineItem[] {
	const subtracted = (label: string, cents: number) => ({
		label,
		amount: cents > 0 ? `−${money(cents)}` : money(0)
	});
	return [
		{ label: 'Stay price', amount: money(payout.stayCents) },
		...(payout.refundedCents > 0
			? [subtracted('Refunded to your guest', payout.refundedCents)]
			: []),
		subtracted('Better Guests fee', payout.feeCents),
		subtracted('Cash back to your guest', payout.cashbackCents)
	];
}

export function payoutTitle(payout: StayPayout): string {
	return payout.state === 'sent' ? 'Your payout' : 'Estimated payout';
}

export function payoutWords(payout: StayPayout, reviewDay: string): string {
	switch (payout.state) {
		case 'sent':
			return payout.payoutCents > 0
				? 'Sent to your Stripe account.'
				: 'Nothing to send for this stay.';
		case 'upcoming':
			return `Sent after photo review closes on ${reviewDay}. Cash back can still change the amount.`;
		case 'in_review':
			return `Photo review closes ${reviewDay}. The amount can change until then.`;
		case 'sending':
			return 'Waiting to be sent.';
		case 'awaiting_setup':
			return 'Set up payouts so we can send this. We hold it until then.';
		case 'on_hold':
			return 'On hold, so it has not been sent.';
		default:
			return 'Not sent yet.';
	}
}
