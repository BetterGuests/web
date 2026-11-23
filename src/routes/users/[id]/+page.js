import { error } from '@sveltejs/kit';
import { loadHost } from '#lib/stays.js';

/** @type {import('./$types').PageLoad} */
export async function load({ params, fetch, parent }) {
	const host = await loadHost({ fetch, parent }, params.id);
	if (!host) error(404, 'We could not find that host.');
	return { host };
}
