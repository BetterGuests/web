import {
	API_BASE_URL,
	CLERK_PUBLISHABLE_KEY,
	PERSONA_ENVIRONMENT_ID,
	STRIPE_PUBLISHABLE_KEY
} from '$env/static/private';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => ({
	clerkPublishableKey: CLERK_PUBLISHABLE_KEY,
	stripePublishableKey: STRIPE_PUBLISHABLE_KEY,
	apiBaseUrl: API_BASE_URL,
	personaEnvironmentId: PERSONA_ENVIRONMENT_ID
});
