import { getPublicProfile, type PublicProfile } from '#lib/api/publicProfile.ts';
import { MOCK_LISTINGS } from '$app/env/public'; // MOCK-LISTINGS
import { api, failureOf, setApiBaseUrl } from '#lib/api/api.ts';
import {
	isRecord,
	readArray,
	readBoolean,
	readField,
	readNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';
import { guestFavoriteBadge } from '#lib/stays/badges.ts';
import { readListingPhotos } from '#lib/stays/listingPhotos.ts';
import { findMockListing, isMockListingId, mockListings } from '#lib/stays/mockListings.ts'; // MOCK-LISTINGS
import { SAMPLE_NIGHTS } from '#lib/stays/stayPricing.ts';
import type {
	CashBackGroup,
	HostProfile,
	LoadContext,
	Stay,
	StayCategory,
	StayType
} from '#lib/stays/types.ts';
import { amenityLabel } from '#lib/stays/stayFilters.ts';

const CENTS_PER_DOLLAR = 100;
const PARAGRAPH_BREAK = /\n{2,}/;
const NOT_FOUND = 404;
const BAD_REQUEST = 400;

const TYPE_LABELS: Readonly<Record<string, StayType>> = {
	house: 'House',
	cabin: 'Cabin',
	villa: 'Villa',
	apartment: 'Apartment',
	condo: 'Condo',
	townhouse: 'Townhouse',
	cottage: 'Cottage',
	unique: 'Unique stay'
};

function stayCategory(listing: unknown): StayCategory {
	const type = readOptionalString(listing, 'type');
	if (type && type !== 'entire_place') return 'Room';
	if (readOptionalString(listing, 'property_type') === 'unique') return 'Unique stay';
	return 'House';
}

export function hostId(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

function readCashBack(listing: unknown): CashBackGroup[] | undefined {
	if (!Array.isArray(readField(listing, 'cash_back'))) return undefined;
	return readArray(listing, 'cash_back').map((group) => ({
		key: readString(group, 'key'),
		label: readString(group, 'label'),
		amount: readNumber(group, 'amount_cents') / 100,
		chores: readArray(group, 'chores').filter((chore) => typeof chore === 'string')
	}));
}

export function toStay(listing: unknown): Stay {
	const place = readField(listing, 'location');
	const city = readString(place, 'city');
	const location = [city, readString(place, 'region')].filter(Boolean).join(', ');
	const price = readField(listing, 'price');
	const nightly = isRecord(price) ? readNumber(price, 'nightly_cents') / CENTS_PER_DOLLAR : null;
	const cashBack = readCashBack(listing);
	const cleaningFee = readNumber(price, 'cleaning_fee_cents') / CENTS_PER_DOLLAR;
	const hostName = readString(listing, 'host_name') || 'Host';
	const beds = readNumber(listing, 'beds');
	const bedsLabel = `${beds} ${beds === 1 ? 'bed' : 'beds'}`;
	const description = readString(listing, 'description');
	const about = description.split(PARAGRAPH_BREAK).filter(Boolean);
	const summary = readString(listing, 'summary');
	const photos = readListingPhotos(listing);
	const rating = readField(listing, 'rating');
	const average = isRecord(rating) ? readNumber(rating, 'average') : null;
	const reviewCount = isRecord(rating) ? readNumber(rating, 'count') : 0;
	const badge = guestFavoriteBadge(average, reviewCount);
	const topPercent = readField(listing, 'top_percent');
	const latitude = readNumber(place, 'latitude');
	const longitude = readNumber(place, 'longitude');
	return {
		id: readString(listing, 'id'),
		title: readString(listing, 'title'),
		accent: '',
		location,
		coords: { lat: latitude, lon: longitude },
		type: TYPE_LABELS[readString(listing, 'property_type')] ?? 'House',
		category: stayCategory(listing),
		earnsMoneyBack: cashBack === undefined || cashBack.length > 0,
		cashBack,
		rules: readArray(listing, 'rules').map((rule) => readString(rule, 'title')),
		rulesSet: readBoolean(listing, 'rules_set'),
		openToUnverified: true,
		meta: `${city} · ${bedsLabel}`,
		bedsLabel,
		rating: average,
		reviewCount,
		...(badge ? { badge } : {}),
		...(typeof topPercent === 'number' ? { topPercent } : {}),
		publishedAt: readOptionalString(listing, 'published_at') ?? '',
		total: nightly === null ? null : nightly * SAMPLE_NIGHTS,
		totalWas: null,
		cleaningFee,
		lat: latitude,
		lon: longitude,
		host: {
			id: hostId(hostName),
			name: hostName,
			avatarUrl: readOptionalString(listing, 'host_avatar_url') ?? '',
			since: new Date(readString(listing, 'created_at')).getFullYear(),
			replies: ''
		},
		guests: readNumber(listing, 'max_guests'),
		bedrooms: readNumber(listing, 'bedrooms'),
		baths: readNumber(listing, 'bathrooms'),
		minimumNights: readNumber(listing, 'minimum_nights'),
		quickTake: summary.length > 0 ? summary : (about[0] ?? ''),
		about: about.length > 0 ? about : [description],
		amenities: readArray(listing, 'amenities')
			.filter((item): item is string => typeof item === 'string')
			.map(amenityLabel),
		photos: photos.map((photo) => photo.url),
		cardPhotos: photos.map((photo) => photo.cardUrl),
		photoAlts: photos.map((photo) => photo.alt),
		checkInTime: readString(listing, 'check_in_time') || '15:00',
		checkOutTime: readString(listing, 'check_out_time') || '11:00'
	};
}

// MOCK-LISTINGS
function withMocks(): boolean {
	return MOCK_LISTINGS === 'true';
}

async function configureApi(parent: LoadContext['parent']): Promise<void> {
	const { apiBaseUrl } = await parent();
	setApiBaseUrl(apiBaseUrl);
}

export async function loadStays({ fetch, parent }: LoadContext): Promise<Stay[]> {
	await configureApi(parent);
	const body = await api('/api/v1/listings', { fetch });
	// MOCK-LISTINGS
	const listings = readArray(body, 'listings');
	return (withMocks() ? [...listings, ...mockListings()] : listings).map((listing) =>
		toStay(listing)
	);
}

export async function loadStay({ fetch, parent }: LoadContext, id: string): Promise<Stay | null> {
	await configureApi(parent);
	// MOCK-LISTINGS
	if (withMocks() && isMockListingId(id)) {
		const mock = findMockListing(id);
		return mock ? toStay(mock) : null;
	}
	try {
		return toStay(await api(`/api/v1/listings/${encodeURIComponent(id)}`, { fetch }));
	} catch (failure) {
		const { status } = failureOf(failure);
		if (status === NOT_FOUND || status === BAD_REQUEST) return null;
		throw failure;
	}
}

export async function loadPublicProfile(
	{ fetch, parent }: LoadContext,
	userId: string
): Promise<PublicProfile | null> {
	await configureApi(parent);
	try {
		return await getPublicProfile(userId, { fetch });
	} catch (failure) {
		if (failureOf(failure).status === NOT_FOUND) return null;
		throw failure;
	}
}

export async function loadHost(context: LoadContext, id: string): Promise<HostProfile | null> {
	const all = await loadStays(context);
	const hosted = all.filter((stay) => stay.host.id === id);
	const [first] = hosted;
	if (!first) return null;
	return { ...first.host, stays: hosted };
}
