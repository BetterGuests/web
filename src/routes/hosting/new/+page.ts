import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { isNewListingPageOn } from '#lib/features.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = () => {
	if (!isNewListingPageOn()) redirect(307, resolve('/onboarding/step-2-import'));
};
