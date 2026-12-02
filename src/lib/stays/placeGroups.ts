import { regionOf } from '#lib/stays/cities.ts';
import { US_STATES } from '#lib/stays/macroRegions.ts';
import type { LocatedItem, MacroRegionGroup } from '#lib/stays/types.ts';

export const MIN_STAYS_PER_ROW = 4;
export const JUST_LISTED_LIMIT = 12;

export interface PublishedItem extends LocatedItem {
	publishedAt: string;
}

const JUST_LISTED = { name: 'Just listed', title: 'Just listed', href: '/map' } as const;
const MORE_PLACES = { name: 'More places', title: 'More places to stay', href: '/map' } as const;

const STATE_BY_KEY = new Map<string, string>(
	US_STATES.flatMap(({ value, label }): [string, string][] => [
		[value.toLowerCase(), label],
		[label.toLowerCase(), label]
	])
);

export interface PlaceGroup<T> extends MacroRegionGroup<T> {
	href: string;
}

function stateOf(location: string): string | null {
	return STATE_BY_KEY.get(regionOf(location).toLowerCase()) ?? null;
}

function newestFirst<T extends PublishedItem>(items: readonly T[]): T[] {
	return [...items].sort((first, second) => second.publishedAt.localeCompare(first.publishedAt));
}

export function groupByPlace<T extends PublishedItem>(items: readonly T[]): PlaceGroup<T>[] {
	if (items.length === 0) return [];
	const byState = new Map<string, T[]>();
	const leftovers: T[] = [];
	for (const item of newestFirst(items)) {
		const state = stateOf(item.location);
		if (state) byState.set(state, [...(byState.get(state) ?? []), item]);
		else leftovers.push(item);
	}
	const states = [...byState.entries()].sort(
		([firstName, first], [secondName, second]) =>
			second.length - first.length || firstName.localeCompare(secondName)
	);
	const rows: PlaceGroup<T>[] = [];
	for (const [state, stateItems] of states) {
		if (stateItems.length >= MIN_STAYS_PER_ROW) {
			rows.push({
				name: state,
				title: `Stays in ${state}`,
				href: `/map?where=${encodeURIComponent(state)}`,
				items: stateItems
			});
		} else leftovers.push(...stateItems);
	}
	if (rows.length === 0) return [{ ...JUST_LISTED, items: newestFirst(items) }];
	const rest = newestFirst(leftovers);
	if (rest.length > 0) rows.push({ ...MORE_PLACES, items: rest });
	const opening = { ...JUST_LISTED, items: newestFirst(items).slice(0, JUST_LISTED_LIMIT) };
	return [opening, ...rows];
}
