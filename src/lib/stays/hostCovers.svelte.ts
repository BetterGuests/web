import { SvelteMap } from 'svelte/reactivity';
import { fetchListingSetup } from '#lib/api/listingMedia.ts';

const covers = new SvelteMap<string, string>();
const requested: Record<string, boolean> = {};

export async function reloadCover(listingId: string): Promise<void> {
	try {
		const setup = await fetchListingSetup(listingId);
		covers.set(listingId, setup.photos[0]?.url ?? '');
	} catch {
		requested[listingId] = false;
	}
}

export function hostCover(listingId: string): string {
	if (!requested[listingId]) {
		requested[listingId] = true;
		queueMicrotask(() => void reloadCover(listingId));
	}
	return covers.get(listingId) ?? '';
}
