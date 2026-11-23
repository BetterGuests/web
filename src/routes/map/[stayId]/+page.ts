import { error } from '@sveltejs/kit';
import { loadStay } from '#lib/stays/stays.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const stay = await loadStay({ fetch, parent }, params.stayId);
	if (!stay) error(404, 'We could not find that stay.');
	return { stay };
};
