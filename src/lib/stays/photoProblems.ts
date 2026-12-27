import type { SetupPhoto } from '../api/listingMedia.ts';
import { MIN_PHOTOS, heldPhotos } from './listingMedia.ts';

export interface PlacePhotos {
	readonly id: string;
	readonly title: string;
	readonly photos: readonly SetupPhoto[];
}

export interface PhotoProblem {
	readonly listingId: string;
	readonly listingTitle: string;
	readonly photo: SetupPhoto;
}

export interface PhotoProblemGroup {
	readonly reason: string;
	readonly inReview: boolean;
	readonly problems: readonly PhotoProblem[];
}

const IN_REVIEW = 'Our team is checking these';
const NO_REASON = 'We can’t use these';

function reasonFor(photo: SetupPhoto): string {
	if (photo.inReview) return IN_REVIEW;
	const reason = photo.refusal.trim();
	return reason ? `${reason.charAt(0).toUpperCase()}${reason.slice(1)}` : NO_REASON;
}

export function photoProblemGroups(places: readonly PlacePhotos[]): PhotoProblemGroup[] {
	const groups: { reason: string; inReview: boolean; problems: PhotoProblem[] }[] = [];
	for (const place of places) {
		for (const photo of heldPhotos(place.photos)) {
			const reason = reasonFor(photo);
			const problem = { listingId: place.id, listingTitle: place.title, photo };
			const group = groups.find((known) => known.reason === reason);
			if (group) group.problems.push(problem);
			else groups.push({ reason, inReview: photo.inReview, problems: [problem] });
		}
	}
	return groups.sort((left, right) => Number(left.inReview) - Number(right.inReview));
}

export function photosStillNeeded(place: PlacePhotos): number {
	return Math.max(0, MIN_PHOTOS - (place.photos.length - heldPhotos(place.photos).length));
}
