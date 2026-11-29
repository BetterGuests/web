import type { MonthSent } from './activity.ts';

export interface ChartFrame {
	readonly width: number;
	readonly height: number;
	readonly left: number;
	readonly right: number;
	readonly top: number;
	readonly bottom: number;
}

export interface ChartPoint {
	readonly x: number;
	readonly y: number;
	readonly month: string;
	readonly sentCents: number;
}

export interface ChartTick {
	readonly y: number;
	readonly cents: number;
}

export interface Chart {
	readonly points: readonly ChartPoint[];
	readonly ticks: readonly ChartTick[];
	readonly line: string;
	readonly area: string;
}

const NICE_STEPS = [1, 2, 2.5, 5, 10];
const GRID_STEPS = 2;
const SMALLEST_CEILING_CENTS = 10_000;
const MONTH_LABEL_ROOM = 34;

export function niceCeiling(cents: number): number {
	const target = Math.max(cents, SMALLEST_CEILING_CENTS);
	const magnitude = 10 ** Math.floor(Math.log10(target));
	const step = NICE_STEPS.find((candidate) => candidate * magnitude >= target) ?? 10;
	return step * magnitude;
}

export function buildChart(months: readonly MonthSent[], frame: ChartFrame): Chart {
	const values = months.map((month) => month.sentCents);
	const ceiling = niceCeiling(Math.max(0, ...values));
	const lowest = Math.min(0, ...values);
	const floor = lowest < 0 ? -niceCeiling(-lowest) : 0;
	const plotWidth = Math.max(frame.width - frame.left - frame.right, 0);
	const plotHeight = frame.height - frame.top - frame.bottom;
	const across = (index: number) =>
		frame.left + (months.length > 1 ? (plotWidth * index) / (months.length - 1) : plotWidth / 2);
	const down = (cents: number) => frame.top + (plotHeight * (ceiling - cents)) / (ceiling - floor);

	const points = months.map((month, index) => ({
		x: across(index),
		y: down(month.sentCents),
		month: month.month,
		sentCents: month.sentCents
	}));
	const ticks = Array.from({ length: GRID_STEPS + 1 }, (_, step) => {
		const cents = floor + ((ceiling - floor) * step) / GRID_STEPS;
		return { y: down(cents), cents };
	});
	const line = points
		.map((point, index) => `${index ? 'L' : 'M'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
		.join(' ');
	const first = points[0];
	const last = points.at(-1);
	const area =
		first && last
			? `${line} L${last.x.toFixed(2)} ${down(0).toFixed(2)} L${first.x.toFixed(2)} ${down(0).toFixed(2)} Z`
			: '';
	return { points, ticks, line, area };
}

export function nearestIndex(points: readonly ChartPoint[], x: number): number {
	let nearest = 0;
	points.forEach((point, index) => {
		if (Math.abs(point.x - x) < Math.abs((points[nearest]?.x ?? 0) - x)) nearest = index;
	});
	return nearest;
}

export function showsMonthLabel(index: number, count: number, width: number): boolean {
	const stride = Math.max(1, Math.ceil((MONTH_LABEL_ROOM * count) / Math.max(width, 1)));
	return (count - 1 - index) % stride === 0;
}

function monthDate(month: string): Date {
	const [year = 0, number = 1] = month.split('-').map(Number);
	return new Date(Date.UTC(year, number - 1, 1));
}

export function shortMonth(month: string): string {
	return monthDate(month).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
}

export function longMonth(month: string): string {
	return monthDate(month).toLocaleDateString('en-US', {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});
}

export function axisMoney(cents: number, currency: string): string {
	return (cents / 100).toLocaleString('en-US', {
		style: 'currency',
		currency: currency.toUpperCase(),
		notation: 'compact',
		minimumFractionDigits: 0,
		maximumFractionDigits: 2
	});
}
