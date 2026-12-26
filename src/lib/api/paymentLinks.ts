import { api, failureOf } from '#lib/api/api.ts';
import {
	parseBookingLink,
	parseListingLink,
	type BookingPaymentLink,
	type ListingPaymentLink
} from '#lib/stays/paymentLink.ts';
import type { Party } from '#lib/requests/tripMemory.ts';

const NOT_FOUND = 404;

const listingPath = (listingId: string) =>
	`/api/v1/listings/${encodeURIComponent(listingId)}/payment-link`;

export async function getListingLink(listingId: string): Promise<ListingPaymentLink | null> {
	try {
		return parseListingLink(await api(listingPath(listingId)));
	} catch (error) {
		if (failureOf(error).status === NOT_FOUND) return null;
		throw error;
	}
}

export async function saveListingLink(listingId: string, url: string): Promise<ListingPaymentLink> {
	return parseListingLink(await api(listingPath(listingId), { method: 'PUT', body: { url } }));
}

export async function removeListingLink(listingId: string): Promise<ListingPaymentLink> {
	return parseListingLink(await api(listingPath(listingId), { method: 'DELETE' }));
}

export async function openBookingLink(
	bookingId: string,
	party?: Party
): Promise<BookingPaymentLink | null> {
	const path = `/api/v1/bookings/${encodeURIComponent(bookingId)}/payment-link`;
	try {
		return parseBookingLink(await api(path, { method: 'POST', body: party ? { ...party } : {} }));
	} catch (error) {
		if (failureOf(error).status === NOT_FOUND) return null;
		throw error;
	}
}
