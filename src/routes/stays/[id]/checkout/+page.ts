import { error, redirect } from '@sveltejs/kit';
import { throwPageError } from '#lib/api/pageError.ts';
import { loadQuote } from '#lib/api/pricing.ts';
import { readHandoff } from '#lib/stays/handoff.ts';
import { onHostPage } from '#lib/stays/quote.ts';
import { loadStay } from '#lib/stays/stays.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = async ({ params, url, fetch, parent }) => {
	const back = `/stays/${encodeURIComponent(params.id)}`;
	const handoff = readHandoff(url.searchParams);
	if (!handoff) redirect(307, back);
	const [stay, quote] = await Promise.all([
		loadStay({ fetch, parent }, params.id),
		loadQuote(params.id, handoff.stay.startsOn, handoff.stay.endsOn)
	]).catch(throwPageError);
	if (!stay) error(404, 'We could not find that stay.');
	if (!onHostPage(quote)) redirect(307, back);
	return { id: params.id, title: stay.title, bookingLink: quote.bookingLink, ...handoff };
};
