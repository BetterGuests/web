import type { ActivityDay } from '#lib/admin/userMap.ts';

export interface ContributionCell {
	readonly date: string;
	readonly count: number;
	readonly level: 0 | 1 | 2 | 3 | 4;
}

export interface ContributionGrid {
	readonly weeks: readonly (readonly (ContributionCell | null)[])[];
	readonly months: readonly { readonly week: number; readonly label: string }[];
	readonly total: number;
	readonly busiest: ContributionCell | null;
}

export const GRID_DAYS = 52 * 7;
const DAYS_PER_WEEK = 7;
const DAY_MS = 86_400_000;
const TOP_LEVEL = 4;
const MIN_WEEKS_BETWEEN_LABELS = 3;
const monthName = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });

function dateAt(time: number): string {
	return new Date(time).toISOString().slice(0, 10);
}

function weekdayOf(date: string): number {
	return new Date(`${date}T00:00:00Z`).getUTCDay();
}

function levelFor(count: number, peak: number): ContributionCell['level'] {
	if (count <= 0 || peak <= 0) return 0;
	return Math.min(TOP_LEVEL, Math.max(1, Math.ceil((count / peak) * TOP_LEVEL))) as 1 | 2 | 3 | 4;
}

export function yearOfDays(days: readonly ActivityDay[], today: string, length = GRID_DAYS) {
	const byDate = new Map(days.map((day) => [day.date, day.active]));
	const end = Date.parse(`${today}T00:00:00Z`);
	return Array.from({ length }, (_, index) => {
		const date = dateAt(end - (length - 1 - index) * DAY_MS);
		return { date, active: byDate.get(date) ?? 0 };
	});
}

export function contributionGrid(days: readonly ActivityDay[]): ContributionGrid {
	const counts = days.map((day) => day.active);
	const peak = Math.max(0, ...counts);
	const cells: (ContributionCell | null)[] = [];
	const first = days[0];
	if (first) for (let pad = 0; pad < weekdayOf(first.date); pad++) cells.push(null);
	let busiest: ContributionCell | null = null;
	days.forEach((day, index) => {
		const count = counts[index] ?? 0;
		const cell: ContributionCell = { date: day.date, count, level: levelFor(count, peak) };
		if (count > 0 && (!busiest || count > busiest.count)) busiest = cell;
		cells.push(cell);
	});
	while (cells.length % DAYS_PER_WEEK !== 0) cells.push(null);

	const weeks: (ContributionCell | null)[][] = [];
	for (let start = 0; start < cells.length; start += DAYS_PER_WEEK) {
		weeks.push(cells.slice(start, start + DAYS_PER_WEEK));
	}

	const months: { week: number; label: string }[] = [];
	weeks.forEach((week, index) => {
		const monthStart = week.find((cell) => cell?.date.endsWith('-01'));
		const firstWeek = index === 0 && week.some(Boolean);
		const anchor = monthStart ?? (firstWeek ? week.find(Boolean) : undefined);
		if (anchor) {
			months.push({ week: index, label: monthName.format(new Date(`${anchor.date}T00:00:00Z`)) });
		}
	});
	const second = months[1];
	if (months[0]?.week === 0 && second && second.week < MIN_WEEKS_BETWEEN_LABELS) months.shift();

	return { weeks, months, total: counts.reduce((sum, count) => sum + count, 0), busiest };
}
