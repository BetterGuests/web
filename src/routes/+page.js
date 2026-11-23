import { loadStays } from '#lib/stays.js';

/** @type {import('./$types').PageLoad} */
export function load({ fetch, parent }) {
	const stays = loadStays({ fetch, parent });
	stays.catch(() => {});
	return { stays };
}
