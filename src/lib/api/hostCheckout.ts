import { checkoutQuote } from '#lib/api/checkoutQuote.ts';
import { hostPageCheckout } from '#lib/api/hostPage.ts';
import { loadStayRules } from '#lib/api/stayRules.ts';
import { hostCheckoutFetcher } from '#lib/stays/hostCheckoutPrice.ts';

const hospitableCheckout = hostCheckoutFetcher({ rules: loadStayRules, priced: checkoutQuote });

const ownPageCheckout = hostCheckoutFetcher({
	rules: loadStayRules,
	priced: checkoutQuote,
	ownPage: hostPageCheckout
});

export function hostCheckout(bookingLink: boolean) {
	return bookingLink ? ownPageCheckout : hospitableCheckout;
}
