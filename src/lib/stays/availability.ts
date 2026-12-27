import { readArray, readOptionalString } from '../api/json.ts';
import { isoDay } from '../requests/tripChange.ts';
import { nightsBetween } from '../requests/nights.ts';
import { NO_RULES, shifted, type StayRules } from './stayRules.ts';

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

function canArrive(day: Date, { days }: StayRules, booked: readonly BookedRange[]): boolean {
	const rule = days.get(isoDay(day));
	if (!rule) return true;
	return rule.arrivals && staysClear(day, shifted(day, rule.minimumNights), booked);
}

function canDepart(start: Date, day: Date, { days }: StayRules): boolean {
	const minimum = days.get(isoDay(start))?.minimumNights ?? 1;
	if (nightsBetween(isoDay(start), isoDay(day)) < minimum) return false;
	return days.get(isoDay(day))?.departures ?? true;
}

function couldEndStay(day: Date, { start, end }: Selection, booked: readonly BookedRange[]) {
	return start && !end && day > start && staysClear(start, day, booked) ? start : null;
}

export function isUnavailable(
	day: Date,
	selection: Selection,
	booked: readonly BookedRange[],
	rules: StayRules = NO_RULES
): boolean {
	const start = couldEndStay(day, selection, booked);
	if (start) return !canDepart(start, day, rules);
	return isBookedNight(day, booked) || !canArrive(day, rules, booked);
}

export function nextSelection(
	day: Date,
	selection: Selection,
	booked: readonly BookedRange[],
	rules: StayRules = NO_RULES
): Selection {
	if (isUnavailable(day, selection, booked, rules)) return selection;
	const start = couldEndStay(day, selection, booked);
	if (start) return { start, end: day };
	return { start: day, end: null };
}

function stillOpen({ start, end }: Selection, booked: readonly BookedRange[]): boolean {
	if (!start) return false;
	return end ? staysClear(start, end, booked) : !isBookedNight(start, booked);
}

export function openSelection(selection: Selection, booked: readonly BookedRange[]): Selection {
	return stillOpen(selection, booked) ? selection : { start: null, end: null };
}
