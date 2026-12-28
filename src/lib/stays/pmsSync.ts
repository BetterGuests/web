import {
	isRecord,
	readArray,
	readBoolean,
	readField,
	readNumber,
	readOptionalNumber,
	readOptionalString,
	readString
} from '../api/json.ts';
import { formatCheckoutCents } from './checkoutLines.ts';

export interface SyncDetails {
	readonly title?: string | undefined;
	readonly description?: string | undefined;
	readonly maxGuests?: number | undefined;
	readonly bedrooms?: number | undefined;
	readonly beds?: number | undefined;
	readonly bathrooms?: number | undefined;
	readonly nightlyCents?: number | undefined;
	readonly photoCount?: number | undefined;
}

export interface SyncPlace {
	readonly id: string;
	readonly name: string;
	readonly address: string;
	readonly coverUrl: string;
	readonly linkedListingId: string;
	readonly suggestedListingId: string;
	readonly details: SyncDetails;
}

export interface SyncListing {
	readonly id: string;
	readonly published: boolean;
	readonly address: string;
	readonly details: SyncDetails;
}

export interface SyncPreview {
	readonly places: SyncPlace[];
	readonly listings: SyncListing[];
}

export interface SyncOutcome {
	readonly propertyId: string;
	readonly listingId: string;
	readonly synced: boolean;
	readonly photosQueued: number;
	readonly message: string;
}

export interface SyncChange {
	readonly label: string;
	readonly before: string;
	readonly after: string;
}

export interface SyncPair {
	readonly propertyId: string;
	readonly listingId: string;
}

export type Matches = Readonly<Record<string, string>>;

function parseDetails(raw: unknown): SyncDetails {
	return {
		title: readOptionalString(raw, 'title'),
		description: readOptionalString(raw, 'description'),
		maxGuests: readOptionalNumber(raw, 'max_guests'),
		bedrooms: readOptionalNumber(raw, 'bedrooms'),
		beds: readOptionalNumber(raw, 'beds'),
		bathrooms: readOptionalNumber(raw, 'bathrooms'),
		nightlyCents: readOptionalNumber(raw, 'nightly_cents'),
		photoCount: readOptionalNumber(raw, 'photo_count')
	};
}

export function parseSyncPreview(raw: unknown): SyncPreview {
	return {
		places: readArray(raw, 'places')
			.filter(isRecord)
			.map((place) => ({
				id: readString(place, 'id'),
				name: readString(place, 'name'),
				address: readString(place, 'address'),
				coverUrl: readString(place, 'cover_url'),
				linkedListingId: readString(place, 'linked_listing_id'),
				suggestedListingId: readString(place, 'suggested_listing_id'),
				details: parseDetails(readField(place, 'details'))
			})),
		listings: readArray(raw, 'listings')
			.filter(isRecord)
			.map((listing) => ({
				id: readString(listing, 'id'),
				published: readString(listing, 'status') === 'published',
				address: readString(listing, 'address'),
				details: parseDetails(readField(listing, 'details'))
			}))
	};
}

export function parseSyncOutcomes(raw: unknown): SyncOutcome[] {
	return readArray(raw, 'results')
		.filter(isRecord)
		.map((result) => ({
			propertyId: readString(result, 'property_id'),
			listingId: readString(result, 'listing_id'),
			synced: readBoolean(result, 'synced'),
			photosQueued: readNumber(result, 'photos_queued'),
			message: readString(result, 'message')
		}));
}

export function firstMatches(places: readonly SyncPlace[]): Matches {
	return Object.fromEntries(
		places.map((place) => [place.id, place.linkedListingId || place.suggestedListingId])
	);
}

export function matchPlace(matches: Matches, propertyId: string, listingId: string): Matches {
	const others: Matches = Object.fromEntries(
		Object.entries(matches).map(([id, matched]) => [
			id,
			listingId && matched === listingId ? '' : matched
		])
	);
	return { ...others, [propertyId]: listingId };
}

export function chosenPairs(matches: Matches, chosen: readonly string[]): SyncPair[] {
	return chosen.flatMap((propertyId) => {
		const listingId = matches[propertyId];
		return listingId ? [{ propertyId, listingId }] : [];
	});
}

export const NIGHTLY_PRICE_LABEL = 'Nightly price';

const plain = (value: string | number) => String(value);
const dollars = (cents: string | number) => formatCheckoutCents(Number(cents), 'USD');

const FIELDS: readonly {
	key: Exclude<keyof SyncDetails, 'photoCount'>;
	label: string;
	show: (value: string | number) => string;
}[] = [
	{ key: 'title', label: 'Title', show: plain },
	{ key: 'description', label: 'Description', show: plain },
	{ key: 'maxGuests', label: 'Guests', show: plain },
	{ key: 'bedrooms', label: 'Bedrooms', show: plain },
	{ key: 'beds', label: 'Beds', show: plain },
	{ key: 'bathrooms', label: 'Bathrooms', show: plain },
	{ key: 'nightlyCents', label: NIGHTLY_PRICE_LABEL, show: dollars }
];

export function changesBetween(ours: SyncDetails, theirs: SyncDetails): SyncChange[] {
	return FIELDS.flatMap(({ key, label, show }) => {
		const before = ours[key];
		const after = theirs[key];
		if (after === undefined || after === before) return [];
		return [{ label, before: before === undefined ? 'Not set' : show(before), after: show(after) }];
	});
}

export function photoPlan(ours: SyncDetails, theirs: SyncDetails): string {
	const kept = ours.photoCount ?? 0;
	if (theirs.photoCount === undefined)
		return `Hospitable sent fewer than 5 photos, so your ${kept} stay.`;
	return `${kept} here now, replaced by ${theirs.photoCount} from Hospitable.`;
}

const words = (address: string) =>
	address
		.toLowerCase()
		.split(/[^\p{L}\p{N}]+/u)
		.filter(Boolean)
		.join(' ');

export function addressDiffers(listing: SyncListing, place: SyncPlace): boolean {
	return words(listing.address) !== words(place.address);
}

export function syncLabel(count: number): string {
	if (count === 0) return 'Choose a place';
	return count === 1 ? 'Overwrite 1 listing' : `Overwrite ${count} listings`;
}
