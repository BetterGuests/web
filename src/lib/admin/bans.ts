export interface SuspendedBooking {
	readonly id: string;
	readonly listingTitle: string;
	readonly bannedIsHost: boolean;
	readonly startsOn: string;
	readonly endsOn: string;
	readonly status: string;
}

export function hasStarted(booking: SuspendedBooking, today: string): boolean {
	return booking.status === 'confirmed' && booking.startsOn <= today;
}

export function cancelWarning(booking: SuspendedBooking): string {
	return `${booking.listingTitle} will be cancelled. This cannot be undone.`;
}
