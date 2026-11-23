import { error } from '@sveltejs/kit';
import { pages, slugs } from '#lib/content/legal.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () => slugs.map((slug) => ({ slug }));

export const load: PageLoad = ({ params }) => {
	const page = pages[params.slug];
	if (!page) error(404, 'Page not found');
	return { page };
};
