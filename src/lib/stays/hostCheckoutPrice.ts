import {
	failureDetails,
	type CheckoutQuote,
	type CheckoutQuoteFetcher
} from '../api/checkoutQuoteParsing.ts';
import { brokenRule, nightsEstimate, type StayRules } from './stayRules.ts';

const SIGN_IN_NEEDED = 401;
const NOT_CONNECTED = 404;
const HOST_CHECKOUT_OFF = 'host_checkout_off';

export interface HostCheckoutSteps {
	readonly rules: (listingId: string) => Promise<StayRules>;
	readonly priced: CheckoutQuoteFetcher;
	readonly ownPage?: CheckoutQuoteFetcher;
}

function canEstimate(failure: unknown, hasOwnPage: boolean): boolean {
	const { status, code } = failureDetails(failure);
	if (status === SIGN_IN_NEEDED) return true;
	return hasOwnPage && (status === NOT_CONNECTED || status >= 500 || code === HOST_CHECKOUT_OFF);
}

export function hostCheckoutFetcher(steps: HostCheckoutSteps): CheckoutQuoteFetcher {
	const { priced, ownPage } = steps;
	return async (listingId, stay, guests, options): Promise<CheckoutQuote> => {
		if (options.reserve) return (ownPage ?? priced)(listingId, stay, guests, options);
		const rules = await steps.rules(listingId);
		const broken = brokenRule(rules, stay);
		if (broken) throw broken;
		if (ownPage && !rules.connected) return ownPage(listingId, stay, guests, options);
		try {
			return await priced(listingId, stay, guests, options);
		} catch (failure) {
			if (!canEstimate(failure, Boolean(ownPage))) throw failure;
			const estimate = nightsEstimate(rules, stay);
			if (estimate) return estimate;
			if (ownPage) return ownPage(listingId, stay, guests, options);
			throw failure;
		}
	};
}
