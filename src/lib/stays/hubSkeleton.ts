export type HubSkeletonView = 'overview' | 'listing' | 'requests' | 'reservation';

/** Picks the loading skeleton that matches the hosting page about to open. */
export function hubSkeletonView(
	routeId: string | null,
	params: Readonly<Record<string, string | undefined>>
): HubSkeletonView {
	if (routeId === '/hosting/requests') return 'requests';
	if (params.bookingId) return 'reservation';
	return params.listingId ? 'listing' : 'overview';
}
