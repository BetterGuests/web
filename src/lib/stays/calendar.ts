import { SvelteDate } from 'svelte/reactivity';
import type { MonthGrid, MonthTile } from '#lib/stays/types.ts';

const MONTH_NAMES: readonly string[] = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'May',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Oct',
	'Nov',
	'Dec'
];

export const monthName = (index: number): string => MONTH_NAMES[index] ?? '';

export function buildMonth(year: number, month: number): MonthGrid {
	const first = new SvelteDate(year, month, 1);
	const length = new SvelteDate(year, month + 1, 0).getDate();
	const cells: (Date | null)[] = [];
	for (let index = 0; index < first.getDay(); index += 1) cells.push(null);
	for (let day = 1; day <= length; day += 1) cells.push(new SvelteDate(year, month, day));
	return {
		name: first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
		cells
	};
}

export function upcomingMonthTiles(from: Date): readonly MonthTile[] {
	return MONTH_NAMES.map((_, offset) => {
		const first = new SvelteDate(from.getFullYear(), from.getMonth() + offset, 1);
		return {
			index: first.getMonth(),
			label: first.toLocaleDateString('en-US', { month: 'long' }),
			year: first.getFullYear()
		};
	});
}
