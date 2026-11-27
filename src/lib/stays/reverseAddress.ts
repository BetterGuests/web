const PHOTON_ORIGIN = 'https://photon.komoot.io';
const TIMEOUT_MS = 8000;
const SUGGESTION_LIMIT = 5;

export interface FoundAddress {
	line1: string;
	line2: string;
	city: string;
	region: string;
	postalCode: string;
	countryCode: string;
}

export interface AddressSuggestion {
	readonly label: string;
	readonly address: FoundAddress;
	readonly latitude: number;
	readonly longitude: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null;

function featuresOf(body: unknown): unknown[] {
	return isRecord(body) && Array.isArray(body.features) ? body.features : [];
}

function addressFromFeature(feature: unknown): FoundAddress | null {
	if (!isRecord(feature) || !isRecord(feature.properties)) return null;
	const properties = feature.properties;
	const text = (key: string) => {
		const value = properties[key];
		return typeof value === 'string' ? value.trim() : '';
	};
	const road = text('street') || (text('type') === 'street' ? text('name') : '');
	const line1 = road ? [text('housenumber'), road].filter(Boolean).join(' ') : '';
	const city = text('city');
	if (!line1 && !city) return null;
	return {
		line1,
		line2: '',
		city,
		region: text('state'),
		postalCode: text('postcode'),
		countryCode: text('countrycode').toUpperCase()
	};
}

export function addressFromPhoton(body: unknown): FoundAddress | null {
	return addressFromFeature(featuresOf(body)[0]);
}

function positionOf(feature: unknown): [longitude: number, latitude: number] | null {
	if (!isRecord(feature) || !isRecord(feature.geometry)) return null;
	const coordinates: unknown = feature.geometry.coordinates;
	if (!Array.isArray(coordinates)) return null;
	const [longitude, latitude] = coordinates as unknown[];
	return typeof longitude === 'number' && typeof latitude === 'number'
		? [longitude, latitude]
		: null;
}

export function suggestionsFromPhoton(body: unknown): AddressSuggestion[] {
	const byLabel = new Map<string, AddressSuggestion>();
	for (const feature of featuresOf(body)) {
		const address = addressFromFeature(feature);
		const position = positionOf(feature);
		if (!address?.line1 || !position) continue;
		const { line1, city, region, postalCode, countryCode } = address;
		const label = [line1, city, region, postalCode, countryCode].filter(Boolean).join(', ');
		const [longitude, latitude] = position;
		if (!byLabel.has(label)) byLabel.set(label, { label, address, latitude, longitude });
	}
	return [...byLabel.values()];
}

async function askPhoton(
	path: string,
	query: Record<string, string>,
	signal?: AbortSignal
): Promise<unknown> {
	const params = new URLSearchParams({ ...query, lang: 'en' });
	const timeout = AbortSignal.timeout(TIMEOUT_MS);
	const response = await fetch(`${PHOTON_ORIGIN}${path}?${params.toString()}`, {
		signal: signal ? AbortSignal.any([signal, timeout]) : timeout
	});
	if (!response.ok) throw new Error(`Address lookup failed (${response.status})`);
	return response.json();
}

export async function lookUpAddress(latitude: number, longitude: number) {
	const query = { lat: String(latitude), lon: String(longitude) };
	return addressFromPhoton(await askPhoton('/reverse', query));
}

export async function searchAddresses(text: string, signal?: AbortSignal) {
	const query = { q: text, limit: String(SUGGESTION_LIMIT) };
	return suggestionsFromPhoton(await askPhoton('/api/', query, signal));
}

const PLACE_KEY = 'place';
const SETTLEMENTS = new Set(['city', 'town', 'village', 'hamlet', 'municipality']);

function isSettlement(feature: unknown): boolean {
	if (!isRecord(feature) || !isRecord(feature.properties)) return false;
	const { osm_key: key, osm_value: value } = feature.properties;
	return key === PLACE_KEY && typeof value === 'string' && SETTLEMENTS.has(value);
}

export async function findCity(text: string, signal?: AbortSignal) {
	const body = await askPhoton('/api/', { q: text, limit: '5', osm_tag: PLACE_KEY }, signal);
	const features = featuresOf(body);
	const position = positionOf(features.find(isSettlement) ?? features[0]);
	return position ? { lat: position[1], lon: position[0] } : null;
}

export interface FoundPlace {
	readonly lat: number;
	readonly lon: number;
	readonly bounds: [west: number, south: number, east: number, north: number] | null;
}

function boundsOf(feature: unknown): FoundPlace['bounds'] {
	if (!isRecord(feature) || !isRecord(feature.properties)) return null;
	const extent: unknown = feature.properties.extent;
	if (!Array.isArray(extent) || extent.length !== 4) return null;
	const [west, north, east, south] = extent as unknown[];
	if (
		typeof west !== 'number' ||
		typeof south !== 'number' ||
		typeof east !== 'number' ||
		typeof north !== 'number'
	)
		return null;
	return [west, south, east, north];
}

export async function findPlace(text: string, signal?: AbortSignal): Promise<FoundPlace | null> {
	const body = await askPhoton('/api/', { q: text, limit: '1' }, signal);
	const feature = featuresOf(body)[0];
	const position = positionOf(feature);
	return position ? { lat: position[1], lon: position[0], bounds: boundsOf(feature) } : null;
}
