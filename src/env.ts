import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	CLERK_PUBLISHABLE_KEY: { schema: (value) => value ?? '' },
	STRIPE_PUBLISHABLE_KEY: { schema: (value) => value ?? '' },
	PERSONA_ENVIRONMENT_ID: { schema: (value) => (value?.length ? value : null) },
	SITE_PASSWORD: { schema: (value) => value ?? '' },
	SITE_GATE: { schema: (value) => value ?? '' },
	TAWK_PROPERTY_ID: { schema: (value) => value ?? '' },
	TAWK_WIDGET_ID: { schema: (value) => value ?? '' },
	// Native ID check pages stay off (404) until legal review signs off.
	NATIVE_ID_CHECK: { schema: (value) => value === 'on' },
	API_BASE_URL: {
		public: true,
		schema: (value) => (value?.length ? value : 'http://localhost:8080')
	}
});
