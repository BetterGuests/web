import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	CLERK_PUBLISHABLE_KEY: { schema: (value) => value ?? '' },
	STRIPE_PUBLISHABLE_KEY: { schema: (value) => value ?? '' },
	PERSONA_ENVIRONMENT_ID: { schema: (value) => (value?.length ? value : null) },
	API_BASE_URL: { schema: (value) => (value?.length ? value : 'http://localhost:8080') }
});
