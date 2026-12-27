import type { Provider } from '#lib/auth/types.ts';

export const OAUTH_STRATEGIES = {
	google: 'oauth_google',
	apple: 'oauth_apple'
} as const satisfies Record<Provider, string>;

export const PROVIDER_NAMES: Readonly<Record<Provider, string>> = {
	google: 'Google',
	apple: 'Apple'
};

export function isProvider(value: string): value is Provider {
	return value in PROVIDER_NAMES;
}

export function providerLabel(provider: string): string {
	return isProvider(provider) ? PROVIDER_NAMES[provider] : provider;
}
