import { error } from '@sveltejs/kit';
import { loadHost } from '#lib/stays/stays.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const host = await loadHost({ fetch, parent }, params.id);
	if (!host) error(404, 'We could not find that host.');
	return { host };
};
