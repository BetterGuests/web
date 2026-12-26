import { error, redirect } from '@sveltejs/kit';
import { throwPageError } from '#lib/api/pageError.ts';
import { getListingReviews } from '#lib/api/reviews.ts';
import { settleStay, type StayArrival } from '#lib/stays/stayArrival.ts';
import { loadStay } from '#lib/stays/stays.ts';
import type { Stay } from '#lib/stays/types.ts';
import type { ListingReviews } from '#lib/trips/types.ts';
import { hasAppStarted } from '#lib/ui/appStarted.ts';
import type { PageLoad } from './$types';

interface StayPageData {
	id: string;
	stay: Stay | null;
	arriving: Promise<StayArrival> | null;
	reviews: Promise<ListingReviews>;
}

const NO_REVIEWS: ListingReviews = { count: 0, average: 0, reviews: [], categories: {} };

const opened = new Map<string, Stay>();

export const load: PageLoad<StayPageData> = async ({ params, url, fetch, parent }) => {
	const { id } = params;
	const trip = url.searchParams.get('trip');
	if (trip) redirect(307, `/trips/${encodeURIComponent(trip)}`);
	const loading = loadStay({ fetch, parent }, id);

	if (hasAppStarted()) {
		const arriving = settleStay(loading).then((arrival) => {
			if (arrival.kind === 'found') opened.set(id, arrival.stay);
			if (arrival.kind === 'missing') opened.delete(id);
			return arrival;
		});
		const reviews = getListingReviews(id, { fetch }).catch(() => NO_REVIEWS);
		return { id, stay: opened.get(id) ?? null, arriving, reviews };
	}

	const stay = await loading.catch(throwPageError);
	if (!stay) {
		const booking = url.searchParams.get('booking');
		if (booking) redirect(307, `/trips/${encodeURIComponent(booking)}`);
		error(404, 'We could not find that stay.');
	}
	const reviews = getListingReviews(id, { fetch }).catch(() => NO_REVIEWS);
	return { id, stay, arriving: null, reviews };
};
