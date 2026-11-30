import { error, redirect } from '@sveltejs/kit';
import { throwPageError } from '#lib/api/pageError.ts';
import { loadStay } from '#lib/stays/stays.ts';
import { checkoutRequest } from '#lib/checkout/request.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ url, fetch, parent }) => {
	const { listing, start, end, guests, datesWork } = checkoutRequest(url.searchParams);
	if (!listing) error(400, 'Pick a stay and your dates first.');
	if (!datesWork) redirect(307, `/stays/${encodeURIComponent(listing)}`);
	const stay = await loadStay({ fetch, parent }, listing).catch(throwPageError);
	if (!stay) error(404, 'We could not find that stay.');
	return { stay, start, end, guests };
};
