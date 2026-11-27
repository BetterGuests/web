export interface SuspendedBooking {
	readonly id: string;
	readonly listingTitle: string;
	readonly bannedIsHost: boolean;
	readonly startsOn: string;
	readonly endsOn: string;
	readonly status: string;
	readonly paidCents: number;
}

export function hasStarted(booking: SuspendedBooking, today: string): boolean {
	return booking.status === 'confirmed' && booking.startsOn <= today;
}

export function cancelWarning(booking: SuspendedBooking, amount: string): string {
	const money =
		booking.paidCents > 0
			? `The guest is refunded ${amount} now.`
			: 'The guest has not been charged, and any card hold is released.';
	return `${booking.listingTitle} will be cancelled. ${money} This cannot be undone.`;
}
