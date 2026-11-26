import { countryName, type Coordinates } from '#lib/admin/countryCentroids.ts';
import { findCity } from '#lib/stays/reverseAddress.ts';

const STORAGE_KEY = 'bg-admin-city-places-v2';
const MISSING = 'missing';

type Saved = Record<string, Coordinates | typeof MISSING>;

function readSaved(): Saved {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		const parsed: unknown = raw ? JSON.parse(raw) : {};
		return typeof parsed === 'object' && parsed !== null ? (parsed as Saved) : {};
	} catch {
		return {};
	}
}

function writeSaved(saved: Saved) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
	} catch {
		return;
	}
}

function queryFor(key: string): string | null {
	const [city = '', code = ''] = key.split('|');
	return city ? `${city}, ${countryName(code)}` : null;
}

export function savedCitySpots(): Map<string, Coordinates> {
	const spots = new Map<string, Coordinates>();
	for (const [key, value] of Object.entries(readSaved())) {
		if (value !== MISSING) spots.set(key, value);
	}
	return spots;
}

const LOOKUP_SPACING_MS = 1000;

function pause(ms: number, signal?: AbortSignal): Promise<void> {
	return new Promise((done) => {
		const timer = setTimeout(done, ms);
		signal?.addEventListener('abort', () => {
			clearTimeout(timer);
			done();
		});
	});
}

export async function locateCities(
	keys: readonly string[],
	signal?: AbortSignal
): Promise<Map<string, Coordinates>> {
	const saved = readSaved();
	let looked = false;
	for (const key of keys) {
		if (signal?.aborted) break;
		if (key in saved) continue;
		const query = queryFor(key);
		if (!query) continue;
		if (looked) await pause(LOOKUP_SPACING_MS, signal);
		looked = true;
		try {
			saved[key] = (await findCity(query, signal)) ?? MISSING;
		} catch {
			break;
		}
	}
	writeSaved(saved);
	return savedCitySpots();
}
