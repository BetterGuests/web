import type { BookingDetail, BookingStatus } from '#lib/api/bookings.ts';
import type { HostListing } from '#lib/stays/hostListings.ts';

type Stay = Pick<
	BookingDetail,
	'id' | 'listingId' | 'listingTitle' | 'status' | 'startsOn' | 'endsOn'
>;

export interface Span {
	readonly from: number;
	readonly to: number;
}

export interface TimelineBar<T> extends Span {
	readonly stay: T;
	readonly lane: number;
}

export interface TimelineRow<T> {
	readonly listingId: string;
	readonly title: string;
	readonly bars: TimelineBar<T>[];
	readonly lanes: number;
}

export interface Timeline<T> {
	readonly firstDay: string;
	readonly dayCount: number;
	readonly rows: TimelineRow<T>[];
}

export interface TimelineDay {
	readonly date: string;
	readonly weekday: string;
	readonly day: number;
	readonly month: string;
	readonly today: boolean;
}

const SHOWN: readonly BookingStatus[] = ['requested', 'pending', 'confirmed', 'completed'];
const DAY_MS = 86_400_000;
const MIN_PAST_DAYS = 28;
const MAX_PAST_DAYS = 366;
const MIN_DAYS_FROM_YESTERDAY = 28;
const MAX_DAYS_FROM_YESTERDAY = 366;
const MIDDAY = 0.5;

const timeOf = (date: string) => Date.parse(`${date}T00:00:00Z`);

export const daysBetween = (from: string, to: string) =>
	Math.round((timeOf(to) - timeOf(from)) / DAY_MS);

export const addDays = (date: string, days: number) =>
	new Date(timeOf(date) + days * DAY_MS).toISOString().slice(0, 10);

const named = (date: string, options: Intl.DateTimeFormatOptions) =>
	new Date(timeOf(date)).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });

const shortDay = (date: string) =>
	named(date, { weekday: 'short', month: 'short', day: 'numeric' });

export function spanOf(
	{ startsOn, endsOn }: Pick<Stay, 'startsOn' | 'endsOn'>,
	firstDay: string,
	dayCount: number
): Span | null {
	const from = Math.max(0, daysBetween(firstDay, startsOn) + MIDDAY);
	const to = Math.min(dayCount, daysBetween(firstDay, endsOn) + MIDDAY);
	return to > from ? { from, to } : null;
}

function pastDayCount(stays: readonly Stay[], today: string): number {
	const earliestArrival = stays.reduce(
		(most, stay) => Math.max(most, daysBetween(stay.startsOn, today)),
		MIN_PAST_DAYS
	);
	return Math.min(MAX_PAST_DAYS, earliestArrival);
}

function daysFromYesterday(stays: readonly Stay[], yesterday: string): number {
	const lastCheckout = stays.reduce(
		(latest, stay) => Math.max(latest, daysBetween(yesterday, stay.endsOn) + 1),
		MIN_DAYS_FROM_YESTERDAY
	);
	return Math.min(MAX_DAYS_FROM_YESTERDAY, lastCheckout);
}

function packLanes<T extends Stay>(
	stays: readonly T[],
	firstDay: string,
	dayCount: number
): TimelineBar<T>[] {
	const laneEnds: number[] = [];
	return [...stays]
		.sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.id.localeCompare(b.id))
		.flatMap((stay) => {
			const span = spanOf(stay, firstDay, dayCount);
			if (!span) return [];
			const open = laneEnds.findIndex((end) => end <= span.from);
			const lane = open === -1 ? laneEnds.length : open;
			laneEnds[lane] = span.to;
			return [{ stay, lane, ...span }];
		});
}

function nextArrival<T extends Stay>(row: TimelineRow<T>, today: string): string {
	const yesterday = addDays(today, -1);
	const current = row.bars.filter((bar) => bar.stay.endsOn >= yesterday);
	const upcoming = current.find((bar) => bar.stay.startsOn >= today);
	return upcoming?.stay.startsOn ?? (current.length > 0 ? today : '');
}

function soonestFirst<T extends Stay>(rows: TimelineRow<T>[], today: string): TimelineRow<T>[] {
	return rows.sort((a, b) => {
		const first = nextArrival(a, today);
		const second = nextArrival(b, today);
		if (first === second) return a.title.localeCompare(b.title);
		if (!first || !second) return first ? -1 : 1;
		return first.localeCompare(second);
	});
}

export function hostTimeline<T extends Stay>(
	listings: readonly HostListing[],
	bookings: readonly T[],
	today: string
): Timeline<T> {
	const yesterday = addDays(today, -1);
	const shown = bookings.filter((stay) => SHOWN.includes(stay.status));
	const current = shown.filter((stay) => stay.endsOn >= yesterday);
	const pastDays = pastDayCount(shown, today);
	const firstDay = addDays(today, -pastDays);
	const dayCount = pastDays - 1 + daysFromYesterday(current, yesterday);
	const titles = new Map(current.map((stay) => [stay.listingId, stay.listingTitle]));
	for (const listing of listings) {
		if (listing.published || titles.has(listing.id)) titles.set(listing.id, listing.title);
	}
	const rows = [...titles].map(([listingId, title]) => {
		const bars = packLanes(
			shown.filter((stay) => stay.listingId === listingId),
			firstDay,
			dayCount
		);
		return { listingId, title, bars, lanes: Math.max(1, ...bars.map((bar) => bar.lane + 1)) };
	});
	return { firstDay, dayCount, rows: soonestFirst(rows, today) };
}

export function timelineDays(firstDay: string, dayCount: number, today: string): TimelineDay[] {
	const yesterday = addDays(today, -1);
	return Array.from({ length: dayCount }, (_, offset) => {
		const date = addDays(firstDay, offset);
		const day = new Date(timeOf(date)).getUTCDate();
		return {
			date,
			day,
			weekday: named(date, { weekday: 'short' }),
			month: offset === 0 || day === 1 || date === yesterday ? named(date, { month: 'short' }) : '',
			today: date === today
		};
	});
}

export function arrivalNote(
	{ status, startsOn, endsOn }: Pick<Stay, 'status' | 'startsOn' | 'endsOn'>,
	today: string
): string {
	if (status === 'requested') return 'Waiting for your answer';
	if (status === 'pending') return 'Waiting for payment';
	if (startsOn === today) return 'Arrives today';
	if (startsOn === addDays(today, 1)) return 'Arrives tomorrow';
	if (startsOn > today) return `Arrives ${shortDay(startsOn)}`;
	if (endsOn === today) return 'Leaves today';
	if (endsOn < today) return `Left ${shortDay(endsOn)}`;
	return `Leaves ${shortDay(endsOn)}`;
}
