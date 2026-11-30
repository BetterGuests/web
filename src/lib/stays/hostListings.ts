const KEY_PREFIX = 'bg.host-listings.v1';

export interface HostListing {
	id: string;
	title: string;
	city: string;
	published: boolean;
}

export type AskToDelete = (targets: readonly HostListing[]) => void;

type ListingStorage = Pick<Storage, 'getItem' | 'setItem'>;

const storageKey = (userId: string) => `${KEY_PREFIX}:${userId}`;

function isHostListing(value: unknown): value is HostListing {
	if (typeof value !== 'object' || value === null) return false;
	const entry = value as Record<string, unknown>;
	return (
		typeof entry.id === 'string' &&
		typeof entry.title === 'string' &&
		typeof entry.city === 'string' &&
		typeof entry.published === 'boolean'
	);
}

export function readHostListings(userId: string, storage?: ListingStorage): HostListing[] {
	try {
		const raw = (storage ?? localStorage).getItem(storageKey(userId));
		const parsed: unknown = JSON.parse(raw ?? '[]');
		return Array.isArray(parsed) ? parsed.filter(isHostListing) : [];
	} catch {
		return [];
	}
}

function writeHostListings(
	userId: string,
	listings: HostListing[],
	storage?: ListingStorage
): void {
	try {
		(storage ?? localStorage).setItem(storageKey(userId), JSON.stringify(listings));
	} catch {
		return;
	}
}

export function rememberHostListing(
	userId: string,
	listing: HostListing,
	storage?: ListingStorage
): void {
	const others = readHostListings(userId, storage).filter((entry) => entry.id !== listing.id);
	writeHostListings(userId, [listing, ...others], storage);
}

export function markHostListingPublished(
	userId: string,
	listingId: string,
	storage?: ListingStorage
): void {
	const listings = readHostListings(userId, storage).map((entry) =>
		entry.id === listingId ? { ...entry, published: true } : entry
	);
	writeHostListings(userId, listings, storage);
}

export function forgetHostListing(
	userId: string,
	listingId: string,
	storage?: ListingStorage
): void {
	const others = readHostListings(userId, storage).filter((entry) => entry.id !== listingId);
	writeHostListings(userId, others, storage);
}
