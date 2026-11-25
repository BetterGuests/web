import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { COUNTRY_HEADER, WAITLIST_PATH, isOpenAbroad, visitorFrom } from '#lib/region/region.ts';

export const handle: Handle = ({ event, resolve }) => {
	const { waitlisted } = visitorFrom(event.request.headers.get(COUNTRY_HEADER));
	if (waitlisted && !isOpenAbroad(event.url.pathname)) redirect(307, WAITLIST_PATH);
	return resolve(event);
};
