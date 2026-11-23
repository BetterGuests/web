import type { StayDescription } from './types.ts';

const MS_PER_NIGHT = 24 * 60 * 60 * 1000;

function parseDay(isoDate: string): Date {
	const [year = Number.NaN, month = Number.NaN, day = Number.NaN] = isoDate.split('-').map(Number);
	return new Date(Date.UTC(year, month - 1, day));
}

function formatDay(isoDate: string): string {
	return parseDay(isoDate).toLocaleDateString('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
}

export function describeStay(start: string, end: string): StayDescription {
	const count = Math.round((parseDay(end).getTime() - parseDay(start).getTime()) / MS_PER_NIGHT);
	return {
		checkIn: formatDay(start),
		checkOut: formatDay(end),
		nights: `${count} ${count === 1 ? 'night' : 'nights'}`
	};
}
