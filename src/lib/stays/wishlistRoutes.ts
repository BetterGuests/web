import { resolve } from '$app/paths';

export const WISHLISTS_HASH = '#wishlists';

export const wishlistsHref = () =>
	`${resolve('/account')}${WISHLISTS_HASH}` as ReturnType<typeof resolve>;

export const reviewsHref = () => `${resolve('/account')}#reviews` as ReturnType<typeof resolve>;

export const tripsHref = () => resolve('/trips');
