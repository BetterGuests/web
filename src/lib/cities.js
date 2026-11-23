const STORAGE_KEY = 'bg:city-visits';

/** @param {string} location */
export function cityOf(location) {
	return location.split(',')[0].trim();
}

/** @returns {Record<string, number>} */
function readVisits() {
	try {
		const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
		return raw && typeof raw === 'object' ? raw : {};
	} catch {
		return {};
	}
}

/** @param {string} location */
export function recordCityVisit(location) {
	const city = cityOf(location);
	const visits = readVisits();
	visits[city] = (visits[city] ?? 0) + 1;
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(visits));
	} catch {
		return;
	}
}

const MIN_CITY_STAYS = 3;

/** @param {string} location */
export function regionOf(location) {
	const parts = location.split(',');
	return parts[parts.length - 1].trim();
}

/**
 * @template {{ location: string }} T
 * @param {T[]} items
 * @param {Record<string, number>} [visits]
 * @returns {{ name: string, kind: 'city' | 'region', visits: number, items: T[] }[]}
 */
export function groupByFrequentCity(items, visits = readVisits()) {
	/** @type {Map<string, T[]>} */
	const cities = new Map();
	for (const item of items) {
		const city = cityOf(item.location);
		cities.set(city, [...(cities.get(city) ?? []), item]);
	}

	/** @type {{ name: string, kind: 'city' | 'region', visits: number, items: T[] }[]} */
	const groups = [];
	/** @type {Map<string, { visits: number, items: T[] }>} */
	const regions = new Map();

	for (const [city, grouped] of cities) {
		if (grouped.length >= MIN_CITY_STAYS) {
			groups.push({ name: city, kind: 'city', visits: visits[city] ?? 0, items: grouped });
			continue;
		}
		const region = regionOf(grouped[0].location);
		const entry = regions.get(region) ?? { visits: 0, items: [] };
		regions.set(region, {
			visits: entry.visits + (visits[city] ?? 0),
			items: [...entry.items, ...grouped]
		});
	}

	for (const [name, entry] of regions) groups.push({ name, kind: 'region', ...entry });

	return groups.sort(
		(a, b) => b.visits - a.visits || b.items.length - a.items.length || a.name.localeCompare(b.name)
	);
}

export { readVisits };
