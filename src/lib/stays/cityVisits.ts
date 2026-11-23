import { cityOf } from '#lib/stays/cities.ts';
import type { CityVisits } from '#lib/stays/types.ts';

const STORAGE_KEY = 'bg:city-visits';

function readVisits(): CityVisits {
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as CityVisits;
	} catch {
		return {};
	}
}

export function recordCityVisit(location: string): void {
	const city = cityOf(location);
	const visits = readVisits();
	visits[city] = (visits[city] ?? 0) + 1;
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(visits));
	} catch {
		return;
	}
}
