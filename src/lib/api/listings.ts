import { untilChecked } from '#lib/stays/untilChecked.ts';
import { api } from '#lib/api/api.ts';
import { readString } from '#lib/api/json.ts';
import type { CreateListingBody } from '#lib/stays/listingForm.ts';

const listingPath = (id: string) => `/api/v1/listings/${encodeURIComponent(id)}`;

export async function createListing(body: CreateListingBody): Promise<string> {
	return readString(await api('/api/v1/listings', { method: 'POST', body }), 'id');
}

export async function publishListing(id: string): Promise<void> {
	await untilChecked(() => api(`${listingPath(id)}/publish`, { method: 'POST' }));
}

export async function deleteListing(id: string): Promise<void> {
	await api(listingPath(id), { method: 'DELETE' });
}
