import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params, url }) => {
	redirect(307, `/book/${encodeURIComponent(params.bookingId)}${url.search}`);
};
