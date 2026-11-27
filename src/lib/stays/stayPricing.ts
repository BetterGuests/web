import { isNewListing } from '#lib/stays/newListing.ts';
import type { PhotoTourSection, Stay, StayTileFields } from '#lib/stays/types.ts';

export const SAMPLE_NIGHTS = 3;

const MEMBER_SAVING_SENTENCE = 'as a member';
const MAX_TILE_PHOTOS = 8;

export function formatUsd(amount: number): string {
	return `$${Math.round(amount).toLocaleString('en-US')}`;
}

export function nightlyPrice(stay: Stay): number {
	return stay.total === null ? 0 : Math.round(stay.total / SAMPLE_NIGHTS);
}

export function nightlyWas(stay: Stay): number {
	return stay.totalWas === null ? 0 : Math.round(stay.totalWas / SAMPLE_NIGHTS);
}

export function savingPercent(stay: Stay): number {
	if (stay.total === null || stay.totalWas === null) return 0;
	return Math.round((1 - stay.total / stay.totalWas) * 100);
}

export function savingLabel(stay: Stay): string {
	const percent = savingPercent(stay);
	return percent > 0 ? `${percent}% off ${MEMBER_SAVING_SENTENCE}` : '';
}

export function photoTour(stay: Stay): PhotoTourSection[] {
	return [{ id: 'photos', title: 'Photos', photos: stay.photos }];
}

export function tileFields(stay: Stay): StayTileFields {
	const percent = savingPercent(stay);
	const discounted = stay.total !== null && stay.totalWas !== null && stay.totalWas > stay.total;
	return {
		imageUrl: stay.cardPhotos[0],
		images: stay.cardPhotos.slice(0, MAX_TILE_PHOTOS),
		meta: stay.bedsLabel,
		price: stay.total === null ? undefined : `${formatUsd(stay.total)} for ${SAMPLE_NIGHTS} nights`,
		was: discounted && stay.totalWas !== null ? formatUsd(stay.totalWas) : undefined,
		saving: percent > 0 ? `Get up to ${percent}% off` : undefined,
		rating: stay.rating,
		reviewCount: stay.reviewCount,
		isNew: isNewListing(stay),
		badge: stay.badge
	};
}
