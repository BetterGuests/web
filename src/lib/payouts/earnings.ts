import type { MonthValue } from './chart.ts';

export interface Earned {
	readonly revenueCents: number;
	readonly feeCents: number;
	readonly cashbackCents: number;
	readonly earnedCents: number;
}

export interface MonthEarned extends Earned {
	readonly month: string;
}

export type RevenueView = 'gross' | 'net';

export function sumEarnings(months: readonly MonthEarned[]): Earned {
	return months.reduce<Earned>(
		(total, month) => ({
			revenueCents: total.revenueCents + month.revenueCents,
			feeCents: total.feeCents + month.feeCents,
			cashbackCents: total.cashbackCents + month.cashbackCents,
			earnedCents: total.earnedCents + month.earnedCents
		}),
		{ revenueCents: 0, feeCents: 0, cashbackCents: 0, earnedCents: 0 }
	);
}

export function viewCents(earned: Earned, view: RevenueView): number {
	return view === 'gross' ? earned.revenueCents : earned.earnedCents;
}

export function viewSeries(months: readonly MonthEarned[], view: RevenueView): MonthValue[] {
	return months.map((month) => ({ month: month.month, cents: viewCents(month, view) }));
}
