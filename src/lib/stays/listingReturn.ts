import { afterNavigate, goto } from '$app/navigation';

export const LOCATION_SECTION = 'location';

export function useListingReturn(listing: () => { path: string; section?: string }) {
	let cameFromListing = false;
	afterNavigate((navigation) => {
		const origin: URL | null | undefined = navigation.from?.url;
		if (origin?.pathname === listing().path) cameFromListing = true;
	});
	return (event: MouseEvent) => {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
		event.preventDefault();
		if (cameFromListing) {
			window.history.back();
			return;
		}
		const { path, section } = listing();
		const target = section ? `${path}#${section}` : path;
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(target, { replace: true });
	};
}
