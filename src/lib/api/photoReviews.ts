import { api } from '#lib/api/api.ts';
import { readArray, readBoolean, readString } from '#lib/api/json.ts';

export type RefusalReason =
	'unrelated' | 'contact_details' | 'personal_information' | 'explicit' | 'violent' | 'hateful';

export interface WaitingPhoto {
	readonly id: string;
	readonly listingTitle: string;
	readonly city: string;
	readonly own: boolean;
	readonly url: string;
}

const PATH = '/api/v1/admin/listing-photos';

export async function listWaitingPhotos(): Promise<WaitingPhoto[]> {
	return readArray(await api(PATH), 'photos').map((photo) => ({
		id: readString(photo, 'id'),
		listingTitle: readString(photo, 'listing_title'),
		city: readString(photo, 'city'),
		own: readBoolean(photo, 'own'),
		url: readString(photo, 'url')
	}));
}

const decide = (id: string, body: { action: string; reason?: RefusalReason }) =>
	api(`${PATH}/${encodeURIComponent(id)}/decision`, { method: 'POST', body });

export async function approvePhoto(id: string): Promise<void> {
	await decide(id, { action: 'approve' });
}

export async function refusePhoto(id: string, reason: RefusalReason): Promise<void> {
	await decide(id, { action: 'refuse', reason });
}
