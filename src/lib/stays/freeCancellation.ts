const FULL_REFUND_NOTICE_DAYS = 5;

export interface CancellationNote {
	readonly lead: string;
	readonly strong: string;
}

export function freeCancellationNote(checkIn: Date, today: Date): CancellationNote {
	const deadline = new Date(
		checkIn.getFullYear(),
		checkIn.getMonth(),
		checkIn.getDate() - FULL_REFUND_NOTICE_DAYS
	);
	const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
	if (deadline <= startOfToday) {
		return { lead: 'Free cancellation for', strong: '4 hours after approval' };
	}
	return {
		lead: 'Free cancellation before',
		strong: deadline.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
	};
}
