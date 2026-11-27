import type { BookingDetail } from '#lib/api/bookings.ts';
import { todayBoard } from '#lib/stays/hostDashboard.ts';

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
