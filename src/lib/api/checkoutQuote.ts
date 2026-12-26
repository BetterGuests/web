import { api } from '#lib/api/api.ts';
import {
	checkoutQuoteBody,
	parseCheckoutQuote,
	type CheckoutQuoteFetcher
} from '#lib/api/checkoutQuoteParsing.ts';

export {
	DATES_TAKEN,
	checkoutProblem,
	failureDetails,
	isHospitableCheckoutUrl,
	parseCheckoutQuote
} from '#lib/api/checkoutQuoteParsing.ts';
export type {
	CheckoutGuests,
	CheckoutLine,
	CheckoutProblem,
	CheckoutQuote,
	CheckoutQuoteFetcher,
	CheckoutStay,
	FailedCheckout
} from '#lib/api/checkoutQuoteParsing.ts';

export const checkoutQuote: CheckoutQuoteFetcher = async (
	listingId,
	stay,
	guests,
	{ reserve, signal }
) =>
	parseCheckoutQuote(
		await api(`/api/v1/listings/${encodeURIComponent(listingId)}/checkout-quote`, {
			method: 'POST',
			body: checkoutQuoteBody(stay, guests, reserve),
			signal
		})
	);
