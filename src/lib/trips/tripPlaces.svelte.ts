import { SvelteMap } from 'svelte/reactivity';
import { api } from '#lib/api/api.ts';
import { toStay } from '#lib/stays/stays.ts';

export interface TripPlace {
	readonly coverUrl: string;
	readonly lat: number;
	readonly lon: number;
	readonly city: string;
}

export interface TripSpot {
	readonly id: string;
	readonly lat: number;
	readonly lon: number;
	readonly coverUrl: string;
	readonly city: string;
	readonly year: string;
	readonly href: string;
}

const places = new SvelteMap<string, TripPlace | null>();
const requested: Record<string, true> = {};

function hasCoordinates(lat: number, lon: number): boolean {
	return Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0);
}

async function fetchPlace(listingId: string): Promise<TripPlace | null> {
	try {
		const stay = toStay(await api(`/api/v1/listings/${encodeURIComponent(listingId)}`));
		return {
			coverUrl: stay.cardPhotos[0] ?? '',
			lat: stay.lat,
			lon: stay.lon,
			city: stay.location.split(',')[0]?.trim() ?? ''
		};
	} catch {
		return null;
	}
}

export function tripPlace(listingId: string): TripPlace | null {
	if (!requested[listingId]) {
		requested[listingId] = true;
		void fetchPlace(listingId).then((place) => places.set(listingId, place));
	}
	return places.get(listingId) ?? null;
}

export function isMappable(place: TripPlace | null): place is TripPlace {
	return place !== null && hasCoordinates(place.lat, place.lon);
}
