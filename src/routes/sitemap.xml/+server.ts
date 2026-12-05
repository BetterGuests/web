import { error } from '@sveltejs/kit';
import { API_BASE_URL } from '$app/env/public';
import { listingIds, sitemap } from '#lib/seo/sitemap.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ fetch, url }) => {
	const response = await fetch(`${API_BASE_URL.replace(/\/+$/, '')}/api/v1/listings`, {
		headers: { Accept: 'application/json' }
	});
	if (!response.ok) error(502, 'The listings could not be loaded.');
	return new Response(sitemap(url.origin, listingIds(await response.json())), {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
