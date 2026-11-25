export const NEW_LISTING_WINDOW_MS = 2 * 24 * 60 * 60 * 1000;

export function isNewListing(
	listing: { publishedAt: string; reviewCount: number },
	now: number = Date.now()
): boolean {
	if (listing.reviewCount > 0) return false;
	return now - Date.parse(listing.publishedAt) <= NEW_LISTING_WINDOW_MS;
}
