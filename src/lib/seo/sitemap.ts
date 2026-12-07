import { readArray, readString } from '#lib/api/json.ts';

/** Ids of the published listings in a GET /api/v1/listings response. */
export function listingIds(body: unknown): string[] {
	return readArray(body, 'listings')
		.map((listing) => readString(listing, 'id'))
		.filter((id) => id !== '');
}

/** The home page and every published stay, as a sitemaps.org XML document. */
export function sitemap(origin: string, ids: readonly string[]): string {
	const pages = ['/', ...ids.map((id) => `/stays/${encodeURIComponent(id)}`)];
	const urls = pages.map((path) => `<url><loc>${origin}${path}</loc></url>`).join('');
	return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}
