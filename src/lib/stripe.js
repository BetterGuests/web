import { loadStripe } from '@stripe/stripe-js';

/** @type {Map<string, Promise<import('@stripe/stripe-js').Stripe | null>>} */
const cache = new Map();

/**
 * @param {string | undefined | null} publishableKey
 * @returns {Promise<import('@stripe/stripe-js').Stripe | null>}
 */
export function getStripe(publishableKey) {
	if (!publishableKey) return Promise.resolve(null);
	let stripe = cache.get(publishableKey);
	if (!stripe) {
		stripe = loadStripe(publishableKey);
		cache.set(publishableKey, stripe);
	}
	return stripe;
}
