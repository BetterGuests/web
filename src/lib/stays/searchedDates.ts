import type { Selection } from '#lib/stays/availability.ts';
import type { SearchState } from '#lib/stays/types.ts';

const NO_DATES: Selection = { start: null, end: null };

let latest = NO_DATES;

export function rememberSearchedDates({
	dateMode,
	start,
	end
}: Pick<SearchState, 'dateMode' | 'start' | 'end'>): void {
	latest = dateMode === 'dates' ? { start, end } : NO_DATES;
}

export function searchedDates(): Selection {
	return latest;
}
