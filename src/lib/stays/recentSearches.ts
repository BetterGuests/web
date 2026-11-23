import type { RecentSearch } from '#lib/stays/types.ts';

const STORAGE_KEY = 'bg.recentSearches.v1';
const MAX_RECENTS = 5;

export function loadRecentSearches(): RecentSearch[] {
	try {
		const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as RecentSearch[];
		return stored.slice(0, MAX_RECENTS);
	} catch {
		return [];
	}
}

export function recordSearch({ where, when }: RecentSearch): void {
	const place = where.trim();
	if (!place) return;
	const rest = loadRecentSearches().filter((item) => item.where !== place);
	try {
		localStorage.setItem(
			STORAGE_KEY,
			JSON.stringify([{ where: place, when }, ...rest].slice(0, MAX_RECENTS))
		);
	} catch {
		return;
	}
}
