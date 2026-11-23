import { loadStays } from '#lib/stays.js';

/** @type {import('./$types').PageLoad} */
export async function load({ fetch, parent }) {
	return { stays: await loadStays({ fetch, parent }) };
}
