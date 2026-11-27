import type { HostListing } from './hostListings.ts';

export const LIVE_HEADLINE = 'Congratulations, your listing is live';
export const FIRST_LISTING_HEADLINE = 'Congratulations on your first listing';

export function publishedHeadline(listings: readonly HostListing[], listingId: string): string {
	const hasAnother = listings.some((listing) => listing.published && listing.id !== listingId);
	return hasAnother ? LIVE_HEADLINE : FIRST_LISTING_HEADLINE;
}
