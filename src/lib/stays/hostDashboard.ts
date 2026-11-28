import type { BookingDetail, BookingStatus } from '#lib/api/bookings.ts';

type Stay = Pick<BookingDetail, 'status' | 'startsOn' | 'endsOn'>;

export interface TodayBoard<T> {
	readonly requests: T[];
	readonly arriving: T[];
	readonly staying: T[];
	readonly leaving: T[];
	readonly upcoming: T[];
}

export type DayState = 'free' | 'held' | 'booked' | 'blocked';

type Blocked = Pick<BookingDetail, 'startsOn' | 'endsOn'>;

export interface CalendarDay {
	readonly date: string;
	readonly day: number;
	readonly state: DayState;
}

export interface Month {
	readonly year: number;
	readonly index: number;
}

const PAID: readonly BookingStatus[] = ['confirmed', 'completed'];
const HOLDING: readonly BookingStatus[] = ['requested', 'pending'];

const pad = (value: number) => String(value).padStart(2, '0');

export function localDay(now: Date): string {
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function todayBoard<T extends Stay>(bookings: readonly T[], today: string): TodayBoard<T> {
	const paid = bookings.filter((booking) => PAID.includes(booking.status));
	return {
		requests: bookings.filter((booking) => booking.status === 'requested'),
		arriving: paid.filter((booking) => booking.startsOn === today),
		staying: paid.filter((booking) => booking.startsOn < today && booking.endsOn > today),
		leaving: paid.filter((booking) => booking.endsOn === today),
		upcoming: bookings.filter(
			(booking) =>
				(PAID.includes(booking.status) || booking.status === 'pending') && booking.startsOn > today
		)
	};
}

const covers = (range: Blocked, date: string) => range.startsOn <= date && date < range.endsOn;

function dayState(bookings: readonly Stay[], blocks: readonly Blocked[], date: string): DayState {
	const covering = bookings.filter((booking) => covers(booking, date));
	if (covering.some((booking) => PAID.includes(booking.status))) return 'booked';
	if (covering.some((booking) => HOLDING.includes(booking.status))) return 'held';
	return blocks.some((block) => covers(block, date)) ? 'blocked' : 'free';
}

export function shiftMonth({ year, index }: Month, by: number): Month {
	const moved = new Date(Date.UTC(year, index + by, 1));
	return { year: moved.getUTCFullYear(), index: moved.getUTCMonth() };
}

export function monthTitle({ year, index }: Month): string {
	return new Date(Date.UTC(year, index, 1)).toLocaleDateString('en-US', {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});
}

export function leadingBlanks({ year, index }: Month): number {
	return new Date(Date.UTC(year, index, 1)).getUTCDay();
}

export function monthDays(
	{ year, index }: Month,
	bookings: readonly Stay[],
	blocks: readonly Blocked[] = []
): CalendarDay[] {
	const length = new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
	return Array.from({ length }, (_, offset) => {
		const day = offset + 1;
		const date = `${year}-${pad(index + 1)}-${pad(day)}`;
		return { date, day, state: dayState(bookings, blocks, date) };
	});
}
