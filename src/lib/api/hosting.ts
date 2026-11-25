import { api } from '#lib/api/api.ts';
import { parseBooking, type BookingDetail } from '#lib/api/bookings.ts';
import { readArray, readString } from '#lib/api/json.ts';
import type { FetchOptions } from '#lib/api/types.ts';
import type { HostListing } from '#lib/stays/hostListings.ts';

export async function listHostListings(options: FetchOptions = {}): Promise<HostListing[]> {
	const raw = await api('/api/v1/hosting/listings', options);
	return readArray(raw, 'listings').map((listing) => ({
		id: readString(listing, 'id'),
		title: readString(listing, 'title'),
		city: readString(listing, 'city'),
		published: readString(listing, 'status') === 'published'
	}));
}

export async function listHostBookings(options: FetchOptions = {}): Promise<BookingDetail[]> {
	const raw = await api('/api/v1/hosting/bookings', options);
	return readArray(raw, 'bookings').map(parseBooking);
}
