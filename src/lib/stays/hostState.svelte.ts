import { listHostListings } from '#lib/api/hosting.ts';

export const hostState: { userId: string; hosting: boolean } = $state({
	userId: '',
	hosting: false
});

export async function refreshHosting(userId: string | null | undefined): Promise<void> {
	const next = userId ?? '';
	if (hostState.userId !== next) {
		hostState.userId = next;
		hostState.hosting = false;
	}
	if (!next) return;
	try {
		const listings = await listHostListings();
		if (hostState.userId === next) {
			hostState.hosting = listings.some((listing) => listing.published);
		}
	} catch {
		return;
	}
}
