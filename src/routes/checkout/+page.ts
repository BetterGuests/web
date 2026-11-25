import { error } from '@sveltejs/kit';
import { throwPageError } from '#lib/api/pageError.ts';
import { loadStay } from '#lib/stays/stays.ts';
import { nightsBetween } from '#lib/checkout/nights.ts';
import type { PageLoad } from './$types';

export const ssr = false;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_GUESTS = 50;

export const load: PageLoad = async ({ url, fetch, parent }) => {
	const listing = url.searchParams.get('listing') ?? '';
	const start = url.searchParams.get('start') ?? '';
	const end = url.searchParams.get('end') ?? '';
	const guests = Math.min(MAX_GUESTS, Math.max(1, Number(url.searchParams.get('guests')) || 1));
	if (!listing || !DATE.test(start) || !DATE.test(end) || nightsBetween(start, end) < 1) {
		error(400, 'Pick a stay and your dates first.');
	}
	const stay = await loadStay({ fetch, parent }, listing).catch(throwPageError);
	if (!stay) error(404, 'We could not find that stay.');
	return { stay, start, end, guests };
};
