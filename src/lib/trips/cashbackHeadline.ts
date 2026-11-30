import type { CashbackRefund } from '../cashback/types.ts';

interface Payout {
	readonly refund: CashbackRefund | undefined;
	readonly paidOut: boolean;
	readonly approved: boolean;
}

export function cashbackHeadline(amount: string, { refund, paidOut, approved }: Payout): string {
	if (refund === 'failed') return `${amount} did not reach your card.`;
	if (paidOut) return `${amount} back.`;
	if (approved || refund === 'pending') return `${amount} on the way.`;
	return `${amount} waiting on your host.`;
}
