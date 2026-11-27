import { SvelteMap } from 'svelte/reactivity';
import { api } from '#lib/api/api.ts';
import { toStay } from '#lib/stays/stays.ts';

export interface StayCover {
	readonly url: string;
	readonly alt: string;
}

const covers = new SvelteMap<string, StayCover | null>();
const requested: Record<string, true> = {};

async function fetchCover(listingId: string): Promise<StayCover | null> {
	try {
		const stay = toStay(await api(`/api/v1/listings/${encodeURIComponent(listingId)}`));
		const [url] = stay.cardPhotos;
		const [alt] = stay.photoAlts ?? [];
		return url ? { url, alt: alt?.trim() ? alt : stay.title } : null;
	} catch {
		return null;
	}
}

export function stayCover(listingId: string): StayCover | null {
	if (!requested[listingId]) {
		requested[listingId] = true;
		void fetchCover(listingId).then((cover) => covers.set(listingId, cover));
	}
	return covers.get(listingId) ?? null;
}
