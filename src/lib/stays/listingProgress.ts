import { MIN_PHOTOS } from './listingMedia.ts';

export type ListingNextPage = 'photos' | 'price' | 'proof' | 'view';

export interface ListingProgress {
	readonly done: number;
	readonly total: number;
	readonly next: ListingNextPage;
	readonly label: string;
}

interface ProgressSetup {
	readonly status: string;
	readonly nightlyCents: number;
	readonly photos: readonly unknown[];
}

const TOTAL_STEPS = 5;
const DETAILS_STEP = 1;
const STEP_NUMBER = { photos: 2, price: 3, proof: 4 } as const;

export function listingProgress(
	setup: ProgressSetup,
	proof: 'submitted' | 'approved' | 'rejected' | null
): ListingProgress {
	if (setup.status === 'published') {
		return { done: TOTAL_STEPS, total: TOTAL_STEPS, next: 'view', label: 'View listing' };
	}
	const pictured = setup.photos.length >= MIN_PHOTOS;
	const priced = setup.nightlyCents > 0;
	const proven = proof === 'approved';
	const done = DETAILS_STEP + [pictured, priced, proven].filter(Boolean).length;
	const next = !pictured ? 'photos' : !priced ? 'price' : 'proof';
	const inReview = next === 'proof' && proof === 'submitted';
	const current = next === 'proof' && proven ? TOTAL_STEPS : STEP_NUMBER[next];
	const label = inReview ? 'In review' : `Step ${current} of ${TOTAL_STEPS}`;
	return { done, total: TOTAL_STEPS, next, label };
}
