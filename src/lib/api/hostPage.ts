import { api } from '#lib/api/api.ts';
import { checkoutQuoteBody, type CheckoutQuoteFetcher } from '#lib/api/checkoutQuoteParsing.ts';
import { loadQuote } from '#lib/api/pricing.ts';
import { hostPageQuote, openedHostPage } from '#lib/stays/hostPage.ts';

export const hostPageCheckout: CheckoutQuoteFetcher = async (
	listingId,
	stay,
	guests,
	{ reserve, signal }
) => {
	const quote = hostPageQuote(await loadQuote(listingId, stay.startsOn, stay.endsOn));
	if (!reserve) return quote;
	const opened = await api(`/api/v1/listings/${encodeURIComponent(listingId)}/booking-link`, {
		method: 'POST',
		body: checkoutQuoteBody(stay, guests, false),
		signal
	});
	return openedHostPage(quote, opened);
};
