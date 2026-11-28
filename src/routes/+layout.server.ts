import {
	CLERK_PUBLISHABLE_KEY,
	PERSONA_ENVIRONMENT_ID,
	STRIPE_PUBLISHABLE_KEY
} from '$app/env/private';
import { API_BASE_URL } from '$app/env/public';
import { COUNTRY_HEADER, visitorFrom } from '#lib/region/region.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ request, locals }) => ({
	locked: locals.locked,
	visitor: visitorFrom(request.headers.get(COUNTRY_HEADER)),
	clerkPublishableKey: CLERK_PUBLISHABLE_KEY,
	stripePublishableKey: STRIPE_PUBLISHABLE_KEY,
	apiBaseUrl: API_BASE_URL,
	personaEnvironmentId: PERSONA_ENVIRONMENT_ID
});
