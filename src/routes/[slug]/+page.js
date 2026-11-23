import { error } from '@sveltejs/kit';
import { pages, slugs } from '#lib/legal.js';

export const prerender = true;

export function entries() {
	return slugs.map((slug) => ({ slug }));
}

/** @param {{ params: { slug: string } }} event */
export function load({ params }) {
	const page = pages[params.slug];
	if (!page) error(404, 'Page not found');
	return { page };
}
