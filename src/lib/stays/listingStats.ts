import type { BookingDetail } from '#lib/api/bookings.ts';
import { todayBoard } from '#lib/stays/hostDashboard.ts';

type Stay = Pick<
	BookingDetail,
	'id' | 'listingId' | 'status' | 'startsOn' | 'endsOn' | 'totalCents' | 'currency'
>;

export interface PendingPayout {
	readonly bookingId: string;
	readonly payoutCents: number;
}

export interface ListingStats {
	readonly revenueCents: number;
	readonly pendingCents: number;
	readonly nightsAhead: number;
	readonly upcoming: number;
	readonly requests: number;
	readonly currency: string;
}

export interface Rated {
	readonly count: number;
	readonly average: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function dayNumber(day: string): number {
	return Date.parse(`${day}T00:00:00Z`) / DAY_MS;
}

/** Nights of a stay that are still to come, counting from today. */
function nightsFrom(stay: Pick<Stay, 'startsOn' | 'endsOn'>, today: string): number {
	const first = Math.max(dayNumber(stay.startsOn), dayNumber(today));
	return Math.max(0, dayNumber(stay.endsOn) - first);
}

export function listingStats(
	bookings: readonly Stay[],
	pending: readonly PendingPayout[],
	today: string
): ListingStats {
	const paid = bookings.filter(
		(booking) => booking.status === 'confirmed' || booking.status === 'completed'
	);
	const ids = new Set(bookings.map((booking) => booking.id));
	const board = todayBoard(bookings, today);
	return {
		revenueCents: paid.reduce((sum, booking) => sum + booking.totalCents, 0),
		pendingCents: pending
			.filter((payout) => ids.has(payout.bookingId))
			.reduce((sum, payout) => sum + payout.payoutCents, 0),
		nightsAhead: paid.reduce((sum, booking) => sum + nightsFrom(booking, today), 0),
		upcoming: board.upcoming.length,
		requests: board.requests.length,
		currency: paid[0]?.currency ?? bookings[0]?.currency ?? 'USD'
	};
}

export function forListing<T extends Pick<Stay, 'listingId'>>(
	bookings: readonly T[],
	listingId: string
): T[] {
	return bookings.filter((booking) => booking.listingId === listingId);
}

/** Average across listings, weighted by how many reviews each has. */
export function overallRating(rated: readonly Rated[]): Rated {
	const count = rated.reduce((sum, item) => sum + item.count, 0);
	if (count === 0) return { count: 0, average: 0 };
	const total = rated.reduce((sum, item) => sum + item.average * item.count, 0);
	return { count, average: total / count };
}
