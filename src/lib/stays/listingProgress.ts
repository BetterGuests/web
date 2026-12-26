import { MIN_PHOTOS, refusedPhotos } from './listingMedia.ts';

export type ListingNextPage = 'photos' | 'price' | 'publish' | 'view';

export interface ListingProgress {
	readonly done: number;
	readonly total: number;
	readonly next: ListingNextPage;
	readonly label: string;
}

interface ProgressSetup {
	readonly status: string;
	readonly nightlyCents: number;
	readonly photos: readonly { readonly screening?: string }[];
}

const TOTAL_STEPS = 4;
const DETAILS_STEP = 1;
const STEP_NUMBER = { photos: 2, price: 3, publish: 4 } as const;

export function listingProgress(setup: ProgressSetup): ListingProgress {
	if (setup.status === 'published') {
		return { done: TOTAL_STEPS, total: TOTAL_STEPS, next: 'view', label: 'View listing' };
	}
	const pictured = setup.photos.length >= MIN_PHOTOS;
	const priced = setup.nightlyCents > 0;
	const done = DETAILS_STEP + [pictured, priced].filter(Boolean).length;
	const next = !pictured ? 'photos' : !priced ? 'price' : 'publish';
	if (next === 'publish' && refusedPhotos(setup.photos).length > 0) {
		return { done, total: TOTAL_STEPS, next, label: 'Check photos' };
	}
	return { done, total: TOTAL_STEPS, next, label: `Step ${STEP_NUMBER[next]} of ${TOTAL_STEPS}` };
}
