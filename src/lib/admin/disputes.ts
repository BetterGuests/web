export interface PaymentDispute {
	readonly id: string;
	readonly listingTitle: string;
	readonly hostName: string;
	readonly status: string;
	readonly reason: string;
	readonly amountCents: number;
	readonly currency: string;
	readonly paidOutCents: number;
	readonly reversibleCents: number;
	readonly reversedCents: number;
	readonly canReverse: boolean;
}

const STATUS_LABELS: Readonly<Record<string, string>> = {
	warning_needs_response: 'Inquiry needs a response',
	warning_under_review: 'Inquiry under review',
	warning_closed: 'Inquiry closed',
	needs_response: 'Needs a response',
	under_review: 'Under review',
	won: 'Won',
	lost: 'Lost'
};

export function disputeStatusLabel(status: string): string {
	return STATUS_LABELS[status] ?? status.replaceAll('_', ' ');
}

export function reversalNote(dispute: PaymentDispute, format: (cents: number) => string): string {
	const closedInOurFavour = dispute.status === 'won' || dispute.status === 'warning_closed';
	if (dispute.reversedCents > 0) {
		const taken = `${format(dispute.reversedCents)} taken back from the host.`;
		return closedInOurFavour
			? `${taken} The dispute closed in our favour, so send it to the host again in Stripe.`
			: taken;
	}
	if (dispute.paidOutCents === 0) return 'The host has not been paid for this stay.';
	if (closedInOurFavour) return 'Closed in our favour. The host keeps the payout.';
	if (dispute.reversibleCents === 0) return 'The whole payout has already been taken back.';
	if (!dispute.canReverse) return 'This is your booking. Someone else on the team has to act.';
	return `The host was paid ${format(dispute.paidOutCents)}.`;
}
