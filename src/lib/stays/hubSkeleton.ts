export type HubSkeletonView =
	'overview' | 'listing' | 'payouts' | 'reviews' | 'requests' | 'reservation';

const WIDE_VIEWS: readonly HubSkeletonView[] = ['payouts', 'reviews'];

/** Picks the loading skeleton that matches the hosting page about to open. */
export function hubSkeletonView(
	routeId: string | null,
	params: Readonly<Record<string, string | undefined>>
): HubSkeletonView {
	if (routeId === '/hosting/payouts') return 'payouts';
	if (routeId === '/hosting/reviews') return 'reviews';
	if (routeId === '/hosting/requests') return 'requests';
	if (params.bookingId) return 'reservation';
	return params.listingId ? 'listing' : 'overview';
}

/** Wide hosting pages drop the side rail, so their skeleton does too. */
export function hubSkeletonIsWide(view: HubSkeletonView): boolean {
	return WIDE_VIEWS.includes(view);
}
