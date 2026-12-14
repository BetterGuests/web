import { error } from '@sveltejs/kit';
import { guideFor } from '#lib/content/pmsGuides.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const found = guideFor(params.provider);
	if (!found) error(404, 'Page not found');
	return found;
};
