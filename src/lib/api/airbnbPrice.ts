import { ApiError, api } from '#lib/api/api.ts';
import { readField } from '#lib/api/json.ts';
import { readAirbnb } from '#lib/stays/airbnb.ts';
import type { AirbnbPrice } from '#lib/stays/types.ts';

const listingPath = (id: string) => `/api/v1/listings/${encodeURIComponent(id)}`;
const ALREADY_CONNECTED = 'that calendar is already connected';

export async function fetchAirbnbPrice(listingId: string): Promise<AirbnbPrice | undefined> {
	return readAirbnb(readField(await api(`${listingPath(listingId)}/airbnb`), 'airbnb'));
}

export async function saveAirbnbPrice(listingId: string, price: AirbnbPrice): Promise<void> {
	await api(`${listingPath(listingId)}/airbnb`, {
		method: 'PUT',
		body: {
			url: price.url,
			nightly_cents: price.nightlyCents,
			cleaning_cents: price.cleaningCents,
			guest_fee_bps: price.guestFeeBps
		}
	});
}

export async function removeAirbnbPrice(listingId: string): Promise<void> {
	await api(`${listingPath(listingId)}/airbnb`, { method: 'DELETE' });
}

export async function connectCalendar(listingId: string, name: string, url: string): Promise<void> {
	try {
		await api(`${listingPath(listingId)}/calendar-sync/feeds`, {
			method: 'POST',
			body: { name, url }
		});
	} catch (error) {
		if (error instanceof ApiError && error.message === ALREADY_CONNECTED) return;
		throw error;
	}
}
