import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { dev } from '$app/env';
import { SITE_GATE, SITE_PASSWORD } from '$app/env/private';
import { EARLY_ACCESS_PATH, isGateOn, isOpenWhileLocked } from '#lib/gate/gate.ts';
import { COUNTRY_HEADER, WAITLIST_PATH, isOpenAbroad, visitorFrom } from '#lib/region/region.ts';
import { PASS_COOKIE, hasPass } from '#lib/server/pass.ts';

export const handle: Handle = ({ event, resolve }) => {
	const { waitlisted } = visitorFrom(event.request.headers.get(COUNTRY_HEADER));
	event.locals.locked =
		isGateOn({ dev, password: SITE_PASSWORD, setting: SITE_GATE }) &&
		!hasPass(event.cookies.get(PASS_COOKIE), SITE_PASSWORD);

	if (waitlisted) {
		if (!isOpenAbroad(event.url.pathname)) redirect(307, WAITLIST_PATH);
	} else if (event.locals.locked && !isOpenWhileLocked(event.url.pathname)) {
		redirect(307, EARLY_ACCESS_PATH);
	}
	return resolve(event);
};
