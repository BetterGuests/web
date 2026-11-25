import { readArray, readOptionalString } from '#lib/api/json.ts';

export interface BookedRange {
	start: Date;
	end: Date;
}

export interface Selection {
	start: Date | null;
	end: Date | null;
}

function parseDay(text: string | undefined | null): Date | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text ?? '');
	if (!match) return null;
	const [, year, month, date] = match;
	return new Date(Number(year), Number(month) - 1, Number(date));
}

export function parseBooked(body: unknown): BookedRange[] {
	return readArray(body, 'booked').flatMap((item) => {
		const start = parseDay(readOptionalString(item, 'starts_on'));
		const end = parseDay(readOptionalString(item, 'ends_on'));
		return start && end && start < end ? [{ start, end }] : [];
	});
}

export function isBookedNight(day: Date, booked: readonly BookedRange[]): boolean {
	return booked.some((range) => day >= range.start && day < range.end);
}

export function staysClear(start: Date, end: Date, booked: readonly BookedRange[]): boolean {
	return !booked.some((range) => start < range.end && end > range.start);
}

function completesStay(day: Date, { start, end }: Selection, booked: readonly BookedRange[]) {
	return Boolean(start && !end && day > start && staysClear(start, day, booked));
}

export function isUnavailable(
	day: Date,
	selection: Selection,
	booked: readonly BookedRange[]
): boolean {
	return isBookedNight(day, booked) && !completesStay(day, selection, booked);
}

export function nextSelection(
	day: Date,
	selection: Selection,
	booked: readonly BookedRange[]
): Selection {
	if (completesStay(day, selection, booked)) return { start: selection.start, end: day };
	if (isBookedNight(day, booked)) return selection;
	return { start: day, end: null };
}

const DEFAULT_SEARCH_DAYS = 730;

const daysAfter = (day: Date, count: number) =>
	new Date(day.getFullYear(), day.getMonth(), day.getDate() + count);

function stillOpen({ start, end }: Selection, booked: readonly BookedRange[]): boolean {
	if (!start) return false;
	return end ? staysClear(start, end, booked) : !isBookedNight(start, booked);
}

export function defaultSelection(
	selection: Selection,
	today: Date,
	booked: readonly BookedRange[],
	minimumNights: number
): Selection {
	if (stillOpen(selection, booked)) return selection;
	const nights = Math.max(1, minimumNights);
	for (let ahead = 1; ahead <= DEFAULT_SEARCH_DAYS; ahead += 1) {
		const start = daysAfter(today, ahead);
		const end = daysAfter(start, nights);
		if (staysClear(start, end, booked)) return { start, end };
	}
	return { start: null, end: null };
}
