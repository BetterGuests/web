import { api, failureOf } from '#lib/api/api.ts';
import { readString } from '#lib/api/json.ts';
import type { CreateListingBody } from '#lib/stays/listingForm.ts';

const NOT_FOUND = 404;

const listingPath = (id: string) => `/api/v1/listings/${encodeURIComponent(id)}`;

export async function createListing(body: CreateListingBody): Promise<string> {
	return readString(await api('/api/v1/listings', { method: 'POST', body }), 'id');
}

export async function publishListing(id: string): Promise<void> {
	await api(`${listingPath(id)}/publish`, { method: 'POST' });
}

export async function isListingPublished(id: string): Promise<boolean> {
	try {
		await api(listingPath(id));
		return true;
	} catch (error) {
		if (failureOf(error).status === NOT_FOUND) return false;
		throw error;
	}
}

export async function deleteListing(id: string): Promise<void> {
	await api(listingPath(id), { method: 'DELETE' });
}
