import type { BookingDetail } from '#lib/api/bookings.ts';
import { todayBoard } from '#lib/stays/hostDashboard.ts';
import { addDays } from '#lib/stays/timeline.ts';

type Stay = Pick<BookingDetail, 'status' | 'startsOn' | 'endsOn' | 'totalCents' | 'currency'>;

export interface HostSummary {
	readonly requests: number;
	readonly upcoming: number;
	readonly bookedCents: number;
	readonly currency: string;
}

const MONTH_LENGTH = 'yyyy-mm'.length;

export function hostSummary(bookings: readonly Stay[], today: string): HostSummary {
	const board = todayBoard(bookings, today);
	const month = today.slice(0, MONTH_LENGTH);
	const earning = bookings.filter(
		(booking) =>
			(booking.status === 'confirmed' || booking.status === 'completed') &&
			booking.startsOn.startsWith(month)
	);
	return {
		requests: board.requests.length,
		upcoming: board.upcoming.length,
		bookedCents: earning.reduce((sum, booking) => sum + booking.totalCents, 0),
		currency: earning[0]?.currency ?? 'USD'
	};
}

const PAST_MONTH_DAYS = 30;

export function pastMonth(
	bookings: readonly Stay[],
	today: string
): Pick<HostSummary, 'bookedCents' | 'currency'> {
	const since = addDays(today, -PAST_MONTH_DAYS);
	const earning = bookings.filter(
		(booking) =>
			(booking.status === 'confirmed' || booking.status === 'completed') &&
			booking.startsOn > since &&
			booking.startsOn <= today
	);
	return {
		bookedCents: earning.reduce((sum, booking) => sum + booking.totalCents, 0),
		currency: earning[0]?.currency ?? 'USD'
	};
}
