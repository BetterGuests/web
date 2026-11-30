import { monthName } from './calendar.ts';
import type { Guests, SearchState } from '#lib/stays/types.ts';

export type SearchWhen = Pick<
	SearchState,
	'dateMode' | 'start' | 'end' | 'flex' | 'stayLength' | 'anyMonths'
>;

const MONTHS = Array.from({ length: 12 }, (_, index) => monthName(index));
const FLEXIBLE_STAY = /^A (weekend|week|month)(?: in (.+))?$/;
const DATE_RANGE = /^([A-Z][a-z]{2} \d{1,2})(?: – ([A-Z][a-z]{2} \d{1,2}))?(?: \(± (\d+)\))?$/;

const emptyWhen = (): SearchWhen => ({
	dateMode: 'dates',
	start: null,
	end: null,
	flex: 'exact',
	stayLength: 'weekend',
	anyMonths: []
});

function dayOnOrAfter(text: string, earliest: Date): Date | null {
	const [name = '', number = ''] = text.split(' ');
	const month = MONTHS.indexOf(name);
	if (month < 0) return null;
	const day = Number(number);
	const floor = new Date(earliest.getFullYear(), earliest.getMonth(), earliest.getDate());
	const sameYear = new Date(floor.getFullYear(), month, day);
	const date = sameYear < floor ? new Date(floor.getFullYear() + 1, month, day) : sameYear;
	return date.getMonth() === month ? date : null;
}

export function whenFromText(text: string, today: Date): SearchWhen {
	const flexible = FLEXIBLE_STAY.exec(text);
	if (flexible) {
		const [, stayLength = 'weekend', months = ''] = flexible;
		const anyMonths = months
			.split(', ')
			.map((name) => MONTHS.indexOf(name))
			.filter((index) => index >= 0);
		return { ...emptyWhen(), dateMode: 'flex', stayLength, anyMonths };
	}
	const range = DATE_RANGE.exec(text);
	if (!range) return emptyWhen();
	const [, from = '', to, flex = 'exact'] = range;
	const start = dayOnOrAfter(from, today);
	if (!start) return emptyWhen();
	const end = to ? dayOnOrAfter(to, start) : null;
	return { ...emptyWhen(), start, end, flex };
}

export function guestsFromText(text: string): Guests {
	const count = (word: string) => Number(new RegExp(`(\\d+) ${word}`).exec(text)?.[1] ?? 0);
	return { adults: count('guest'), children: 0, infants: count('infant'), pets: count('pet') };
}
