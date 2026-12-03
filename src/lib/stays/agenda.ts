import type { BookingDetail, BookingStatus } from '#lib/api/bookings.ts';
import { addDays, daysBetween } from '#lib/stays/timeline.ts';

type Stay = Pick<BookingDetail, 'id' | 'status' | 'startsOn' | 'endsOn'>;

export interface DayAgenda<T> {
	readonly arriving: T[];
	readonly leaving: T[];
	readonly staying: T[];
}

const SHOWN: readonly BookingStatus[] = ['requested', 'confirmed', 'completed'];

export const DAYS_PER_WEEK = 7;

const shown = <T extends Stay>(bookings: readonly T[]) =>
	bookings.filter((stay) => SHOWN.includes(stay.status));

const isBooked = (stay: Stay) => stay.status === 'confirmed' || stay.status === 'completed';

export function dayAgenda<T extends Stay>(bookings: readonly T[], date: string): DayAgenda<T> {
	const stays = shown(bookings);
	const booked = stays.filter(isBooked);
	return {
		arriving: stays.filter((stay) => stay.startsOn === date),
		leaving: booked.filter((stay) => stay.endsOn === date),
		staying: booked.filter((stay) => stay.startsOn < date && stay.endsOn > date)
	};
}

export function busyDays(bookings: readonly Stay[]): Set<string> {
	return new Set(
		shown(bookings).flatMap((stay) =>
			isBooked(stay) ? [stay.startsOn, stay.endsOn] : [stay.startsOn]
		)
	);
}

export function nextBusyDay(bookings: readonly Stay[], after: string): string | undefined {
	return [...busyDays(bookings)].filter((date) => date > after).sort()[0];
}

export function weekDayCount(today: string, lastDay: string): number {
	const needed = Math.max(1, daysBetween(today, lastDay) + 1);
	return Math.ceil(needed / DAYS_PER_WEEK) * DAYS_PER_WEEK;
}

export const weekIndex = (today: string, date: string) =>
	Math.floor(daysBetween(today, date) / DAYS_PER_WEEK);

export const weekStart = (today: string, index: number) => addDays(today, index * DAYS_PER_WEEK);
