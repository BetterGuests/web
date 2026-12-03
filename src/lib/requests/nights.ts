const MS_PER_NIGHT = 24 * 60 * 60 * 1000;

function parseDay(isoDate: string): number {
	const [year = 0, month = 1, day = 1] = isoDate.split('-').map(Number);
	return Date.UTC(year, month - 1, day);
}

export function nightsBetween(start: string, end: string): number {
	return Math.round((parseDay(end) - parseDay(start)) / MS_PER_NIGHT);
}

export function guestsLabel(count: number): string {
	return `${count} ${count === 1 ? 'guest' : 'guests'}`;
}
