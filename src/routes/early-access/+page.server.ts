import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import { SITE_PASSWORD } from '$app/env/private';
import { PASS_COOKIE, PASS_MAX_AGE_SECONDS, isRightPassword, passFor } from '#lib/server/pass.ts';
import type { Actions, PageServerLoad } from './$types';

const BAD_REQUEST = 400;

export const load: PageServerLoad = ({ locals }) => {
	if (!locals.locked) redirect(307, '/');
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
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
