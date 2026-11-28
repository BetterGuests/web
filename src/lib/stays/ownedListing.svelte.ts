import { useClerkContext } from 'svelte-clerk/client';
import { listHostListings } from '#lib/api/hosting.ts';

export function useOwnedListing(listingId: () => string): { readonly owned: boolean } {
	const clerk = useClerkContext();
	let ownedKey = $state('');
	const key = $derived(`${clerk.auth.userId ?? ''}:${listingId()}`);

	$effect(() => {
		const [asked, id] = [key, listingId()];
		if (!clerk.auth.userId) return;
		listHostListings()
			.then((listings) => {
				if (listings.some((listing) => listing.id === id)) ownedKey = asked;
			})
			.catch((error: unknown) => {
				console.warn('Could not check who owns this listing', error);
			});
	});

	return {
		get owned() {
			return ownedKey === key;
		}
	};
}
