import type { HostListing } from './hostListings.ts';

export const LIVE_HEADLINE = 'Your listing is live';
export const FIRST_LISTING_HEADLINE = 'Your first listing is live';

export function publishedHeadline(listings: readonly HostListing[], listingId: string): string {
	const hasAnother = listings.some((listing) => listing.published && listing.id !== listingId);
	return hasAnother ? LIVE_HEADLINE : FIRST_LISTING_HEADLINE;
}
