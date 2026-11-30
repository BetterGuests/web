import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = ({ url }) => {
	const listingId = url.searchParams.get('listing');
	redirect(
		308,
		listingId ? resolve('/hosting/listings/[listingId]', { listingId }) : resolve('/hosting')
	);
};
