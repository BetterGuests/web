export type WishlistStaysPhase = 'loading' | 'failed' | 'ready';

export type WishlistView = 'loading' | 'missing' | 'failed' | 'empty' | 'stays';

interface WishlistViewInput {
	known: boolean;
	savedCount: number | undefined;
	phase: WishlistStaysPhase;
	shownCount: number;
}

export function wishlistView({
	known,
	savedCount,
	phase,
	shownCount
}: WishlistViewInput): WishlistView {
	if (!known) return 'loading';
	if (savedCount === undefined) return 'missing';
	if (savedCount === 0) return 'empty';
	if (phase !== 'ready') return phase;
	return shownCount === 0 ? 'empty' : 'stays';
}
