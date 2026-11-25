import { error } from '@sveltejs/kit';
import { throwPageError } from '#lib/api/pageError.ts';
import { loadStay } from '#lib/stays/stays.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const stay = await loadStay({ fetch, parent }, params.stayId).catch(throwPageError);
	if (!stay) error(404, 'We could not find that stay.');
	return { stay };
};
