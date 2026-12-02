export type ProfileTab = 'listings' | 'reviews';

export type ProfileAnchor = { go: 'tab'; tab: ProfileTab } | { go: 'trips' } | { go: 'wishlists' };

const WISHLIST_ANCHORS: ReadonlySet<string> = new Set(['saved', 'viewed', 'wishlists']);

const TAB_ANCHORS: Readonly<Record<string, ProfileTab | undefined>> = {
	listings: 'listings',
	reviews: 'reviews'
};

export function profileAnchor(hash: string): ProfileAnchor | null {
	const anchor = hash.replace(/^#/, '');
	if (anchor === 'trips') return { go: 'trips' };
	if (WISHLIST_ANCHORS.has(anchor)) return { go: 'wishlists' };
	if (!Object.hasOwn(TAB_ANCHORS, anchor)) return null;
	const tab = TAB_ANCHORS[anchor];
	return tab ? { go: 'tab', tab } : null;
}
