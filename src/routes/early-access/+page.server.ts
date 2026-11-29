import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import { SITE_PASSWORD } from '$app/env/private';
import { createAttemptLimiter } from '#lib/server/attempts.ts';
import { PASS_COOKIE, PASS_MAX_AGE_SECONDS, isRightPassword, passFor } from '#lib/server/pass.ts';
import type { Actions, PageServerLoad } from './$types';

const BAD_REQUEST = 400;
const TOO_MANY_REQUESTS = 429;
const MAX_ATTEMPTS = 10;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

// At most 10 password tries per visitor every 15 minutes. Behind a proxy, set
// adapter-node's ADDRESS_HEADER (for example X-Real-IP on Railway) so each
// visitor is counted separately rather than as the proxy's address.
const attempts = createAttemptLimiter(MAX_ATTEMPTS, ATTEMPT_WINDOW_MS);

export const load: PageServerLoad = ({ locals }) => {
	if (!locals.locked) redirect(307, '/');
};

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		if (!attempts.allow(getClientAddress())) {
			return fail(TOO_MANY_REQUESTS, { wrongPassword: true });
		}
		const attempt = (await request.formData()).get('password');
		if (typeof attempt !== 'string' || !isRightPassword(attempt, SITE_PASSWORD)) {
			return fail(BAD_REQUEST, { wrongPassword: true });
		}
		cookies.set(PASS_COOKIE, passFor(SITE_PASSWORD), {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: !dev,
			maxAge: PASS_MAX_AGE_SECONDS
		});
		redirect(303, '/');
	}
};
