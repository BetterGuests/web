import { guestDiscountPercent } from '#lib/stays/guestDiscounts.svelte.ts';
import { isNewListing } from '#lib/stays/newListing.ts';
import type { PhotoTourSection, Stay, StayTileFields } from '#lib/stays/types.ts';

export const SAMPLE_NIGHTS = 3;

const MEMBER_SAVING_SENTENCE = 'as a member';
const MAX_TILE_PHOTOS = 8;
const CENTS_PER_DOLLAR = 100;

export function formatDollars(amount: number): string {
	const whole = Number.isInteger(Math.round(amount * CENTS_PER_DOLLAR) / CENTS_PER_DOLLAR);
	return amount.toLocaleString('en-US', {
		style: 'currency',
		currency: 'USD',
		minimumFractionDigits: whole ? 0 : 2,
		maximumFractionDigits: 2
	});
}

export function formatUsd(amount: number): string {
	return `$${Math.round(amount).toLocaleString('en-US')}`;
}

export function nightlyPrice(stay: Stay): number {
	return stay.total === null ? 0 : Math.round(stay.total / SAMPLE_NIGHTS);
}

export function nightlyWas(stay: Stay): number {
	return stay.totalWas === null ? 0 : Math.round(stay.totalWas / SAMPLE_NIGHTS);
}

export function exactNightly(stay: Stay): number {
	if (stay.total === null) return 0;
	return Math.round((stay.total / SAMPLE_NIGHTS) * CENTS_PER_DOLLAR) / CENTS_PER_DOLLAR;
}

export function stayCharge(stay: Stay, nights: number): number {
	if (nights < 1) return 0;
	return (Math.round(exactNightly(stay) * CENTS_PER_DOLLAR) * nights) / CENTS_PER_DOLLAR;
}

export function savingPercent(stay: Stay): number {
	if (stay.total === null || stay.totalWas === null) return 0;
	return Math.round((1 - stay.total / stay.totalWas) * 100);
}

export function discountLabel(percent: number): string | undefined {
	return percent > 0 ? `${percent}% off` : undefined;
}

export function savingLabel(stay: Stay): string {
	const percent = savingPercent(stay);
	return percent > 0 ? `${percent}% off ${MEMBER_SAVING_SENTENCE}` : '';
}

export function photoTour(stay: Stay): PhotoTourSection[] {
	return [{ id: 'photos', title: 'Photos', photos: stay.photos }];
}

export const SPONSORED_LABEL = 'Sponsored';

export function stayBadge(stay: Stay): string | undefined {
	return stay.sponsored ? SPONSORED_LABEL : stay.badge;
}

export function tileFields(stay: Stay): StayTileFields {
	const percent = savingPercent(stay);
	const discounted = stay.total !== null && stay.totalWas !== null && stay.totalWas > stay.total;
	return {
		imageUrl: stay.cardPhotos[0],
		images: stay.cardPhotos.slice(0, MAX_TILE_PHOTOS),
		meta: stay.bedsLabel,
		price:
			stay.total === null
				? undefined
				: `${formatDollars(stayCharge(stay, SAMPLE_NIGHTS))} for ${SAMPLE_NIGHTS} nights`,
		was: discounted && stay.totalWas !== null ? formatDollars(stay.totalWas) : undefined,
		saving: percent > 0 ? `Get up to ${percent}% off` : undefined,
		discount: discountLabel(Math.max(percent, guestDiscountPercent(stay.id))),
		rating: stay.rating,
		reviewCount: stay.reviewCount,
		isNew: isNewListing(stay),
		badge: stayBadge(stay)
	};
}

const AIRBNB_MARKUP = 1.2;

export function airbnbEstimate(charge: number): number {
	return charge > 0 ? Math.round(charge * AIRBNB_MARKUP) : 0;
}

interface AirbnbTrip {
	start: string;
	end: string;
	guests: number;
}

export function airbnbTotal(stay: Stay, charge: number, nights: number): number {
	return stay.airbnbNightly && nights > 0
		? Math.round(stay.airbnbNightly * nights)
		: airbnbEstimate(charge);
}

export function airbnbLink(stay: Stay, trip: AirbnbTrip): string {
	if (stay.airbnbUrl) return stay.airbnbUrl;
	const params = new URLSearchParams({
		checkin: trip.start,
		checkout: trip.end,
		adults: String(Math.max(1, trip.guests))
	});
	return `https://www.airbnb.com/s/${encodeURIComponent(stay.location)}/homes?${params}`;
}
