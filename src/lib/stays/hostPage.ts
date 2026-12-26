import { readBoolean, readString } from '../api/json.ts';
import { CheckoutQuoteInvalid, type CheckoutQuote } from '../api/checkoutQuoteParsing.ts';
import { nightsCount, type Quote } from './quote.ts';

function securePage(address: string): string {
	try {
		const { protocol, href } = new URL(address);
		return protocol === 'https:' ? href : '';
	} catch {
		return '';
	}
}

export function hostPageQuote(quote: Quote): CheckoutQuote {
	return {
		quoteId: '',
		bookingUrl: '',
		currency: quote.currency,
		lines: [
			{
				kind: 'stay',
				label: nightsCount(quote.nightlyCents.length),
				amountCents: quote.totalCents
			}
		],
		totalCents: quote.totalCents,
		estimate: true
	};
}

export function openedHostPage(quote: CheckoutQuote, raw: unknown): CheckoutQuote {
	const bookingUrl = securePage(readString(raw, 'booking_url'));
	if (!bookingUrl) throw new CheckoutQuoteInvalid();
	return { ...quote, bookingUrl, pickDatesAgain: !readBoolean(raw, 'fills_dates') };
}

export function bookingLinkNote(url: string, fillsDates: boolean): string {
	if (!url) return 'Leave this empty if Hospitable is connected. We make that link for you.';
	return fillsDates
		? 'Saved. We put each guest’s dates in this link.'
		: 'Saved, but we found no dates in it. Guests will pick their dates again.';
}
