import { api } from '#lib/api/api.ts';
import { parseQuote, type Quote } from '#lib/stays/quote.ts';

export async function loadQuote(listingId: string, start: string, end: string): Promise<Quote> {
	const dates = new URLSearchParams({ starts_on: start, ends_on: end });
	return parseQuote(await api(`/api/v1/listings/${encodeURIComponent(listingId)}/quote?${dates}`));
}
