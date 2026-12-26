import { NEW_LISTING_PAGE } from '$app/env/public';

export function isNewListingPageOn(): boolean {
	return NEW_LISTING_PAGE === 'true';
}
