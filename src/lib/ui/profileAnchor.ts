export type ProfileTab = 'wishlists' | 'listings' | 'reviews';

export type ProfileAnchor = { go: 'tab'; tab: ProfileTab } | { go: 'trips' };

const TAB_ANCHORS: Readonly<Record<string, ProfileTab | undefined>> = {
	saved: 'wishlists',
	viewed: 'wishlists',
	wishlists: 'wishlists',
	listings: 'listings',
	reviews: 'reviews'
};

export function profileAnchor(hash: string): ProfileAnchor | null {
	const anchor = hash.replace(/^#/, '');
	if (anchor === 'trips') return { go: 'trips' };
	if (!Object.hasOwn(TAB_ANCHORS, anchor)) return null;
	const tab = TAB_ANCHORS[anchor];
	return tab ? { go: 'tab', tab } : null;
}
