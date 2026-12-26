import { readBoolean, readOptionalNumber, readOptionalString, readString } from '../api/json.ts';

export interface ListingPaymentLink {
	readonly url: string;
	readonly fillsDates: boolean;
	readonly automatic: boolean;
}

export interface BookingPaymentLink {
	readonly url: string;
	readonly site: string;
	readonly fillsDates: boolean;
	readonly totalCents?: number;
	readonly currency?: string;
}

export const PAYMENT_LINK_PROBLEM = 'Paste the full link. It starts with https://.';

export function parseListingLink(raw: unknown): ListingPaymentLink {
	return {
		url: readString(raw, 'url'),
		fillsDates: readBoolean(raw, 'fills_dates'),
		automatic: readBoolean(raw, 'automatic')
	};
}

function secureSite(url: string): string {
	try {
		const { protocol, hostname } = new URL(url);
		return protocol === 'https:' ? hostname.replace(/^www\./, '') : '';
	} catch {
		return '';
	}
}

export function parseBookingLink(raw: unknown): BookingPaymentLink | null {
	const url = readString(raw, 'url');
	const site = secureSite(url);
	if (!site) return null;
	return {
		url,
		site,
		fillsDates: readBoolean(raw, 'fills_dates'),
		totalCents: readOptionalNumber(raw, 'total_cents'),
		currency: readOptionalString(raw, 'currency')
	};
}

export function pastedLink(text: string): string | null {
	const link = text.trim();
	return secureSite(link).includes('.') ? link : null;
}

export function needsPaymentLink(saved: ListingPaymentLink | null, text: string): boolean {
	return saved !== null && !saved.automatic && text.trim() === '';
}

export function savedLinkNote(link: ListingPaymentLink): string {
	if (!link.url) return '';
	return link.fillsDates
		? 'Saved. We put each guest’s dates in this link.'
		: 'Saved, but we found no dates in it. Guests will pick their dates again.';
}
