import { error } from '@sveltejs/kit';
import { loadStay } from '#lib/stays.js';

/** @type {import('./$types').PageLoad} */
export async function load({ params, fetch, parent }) {
	const stay = await loadStay({ fetch, parent }, params.id);
	if (!stay) error(404, 'We could not find that stay.');
	return { stay };
}
