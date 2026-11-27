import type { TripNotification } from '#lib/trips/types.ts';

const CASH_BACK_KINDS = new Set(['cashback_paid', 'cashback_earned']);
const AMOUNT = /\$[\d,]+(?:\.\d{2})?/;

export interface CashBackCelebration {
	readonly notificationId: string;
	readonly bookingId: string;
	readonly amount: string;
	readonly hostReviewed: boolean;
}

export function pickCelebration(
	items: readonly TripNotification[],
	alreadyShown: ReadonlySet<string>
): CashBackCelebration | null {
	const due = items.find(
		(item) =>
			!item.read &&
			item.role === 'guest' &&
			CASH_BACK_KINDS.has(item.kind) &&
			!alreadyShown.has(item.id)
	);
	if (!due) return null;
	return {
		notificationId: due.id,
		bookingId: due.bookingId,
		amount: AMOUNT.exec(due.title)?.[0] ?? '',
		hostReviewed: items.some(
			(item) => item.kind === 'review_published' && item.bookingId === due.bookingId
		)
	};
}
