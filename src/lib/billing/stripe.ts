import { loadStripe, type Stripe } from '@stripe/stripe-js';

const cache = new Map<string, Promise<Stripe | null>>();

export function getStripe(publishableKey: string | undefined | null): Promise<Stripe | null> {
	if (!publishableKey) return Promise.resolve(null);
	let stripe = cache.get(publishableKey);
	if (!stripe) {
		stripe = loadStripe(publishableKey).catch((error: unknown) => {
			cache.delete(publishableKey);
			throw error;
		});
		cache.set(publishableKey, stripe);
	}
	return stripe;
}
