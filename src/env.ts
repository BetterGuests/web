import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	CLERK_PUBLISHABLE_KEY: { schema: (value) => value ?? '' },
	STRIPE_PUBLISHABLE_KEY: { schema: (value) => value ?? '' },
	SITE_PASSWORD: { schema: (value) => value ?? '' },
	SITE_GATE: { schema: (value) => value ?? '' },
	TAWK_PROPERTY_ID: { schema: (value) => value ?? '' },
	TAWK_WIDGET_ID: { schema: (value) => value ?? '' },
	HOSPITABLE_API_TOKEN: { schema: (value) => value ?? '' },
	MOCK_LISTINGS: {
		public: true,
		schema: (value) => value ?? ''
	},
	NEW_LISTING_PAGE: {
		public: true,
		schema: (value) => value ?? ''
	},
	API_BASE_URL: {
		public: true,
		schema: (value) => (value?.length ? value : 'http://localhost:8080')
	}
});
