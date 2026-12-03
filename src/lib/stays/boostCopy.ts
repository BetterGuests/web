import type { Placement } from '#lib/api/boostParsing.ts';

const CENTS_PER_DOLLAR = 100;
const MS_PER_DAY = 86_400_000;

const PLACEMENT_LABELS: Record<Placement, string> = {
	search: 'Top of search',
	map: 'Top of the map list',
	home: 'Featured on the home page',
	saved: 'Featured on wishlists'
};

export function placementLabel(placement: Placement): string {
	return PLACEMENT_LABELS[placement];
}

export function boostPrice(priceCents: number): string {
	return `$${(priceCents / CENTS_PER_DOLLAR).toFixed(2)} every 30 days`;
}

export function daysLeft(endsAt: string, now: number = Date.now()): number {
	return Math.max(0, Math.ceil((new Date(endsAt).getTime() - now) / MS_PER_DAY));
}

export function boostStatus(autoRenew: boolean, endsAt: string, now: number = Date.now()): string {
	const days = daysLeft(endsAt, now);
	const unit = days === 1 ? 'day' : 'days';
	return autoRenew ? `Renews in ${days} ${unit}` : `Ends in ${days} ${unit}`;
}
