import { regionOf } from '#lib/stays/cities.ts';
import type { FoundPlace } from '#lib/stays/reverseAddress.ts';
import type { LocatedItem, MacroRegionGroup } from '#lib/stays/types.ts';

type StatePair = readonly [string, string];

const STATES: Readonly<Record<string, readonly StatePair[]>> = {
	'West Coast': [
		['AK', 'Alaska'],
		['AZ', 'Arizona'],
		['CA', 'California'],
		['CO', 'Colorado'],
		['HI', 'Hawaii'],
		['ID', 'Idaho'],
		['MT', 'Montana'],
		['NV', 'Nevada'],
		['NM', 'New Mexico'],
		['OR', 'Oregon'],
		['UT', 'Utah'],
		['WA', 'Washington'],
		['WY', 'Wyoming']
	],
	Midwest: [
		['IL', 'Illinois'],
		['IN', 'Indiana'],
		['IA', 'Iowa'],
		['KS', 'Kansas'],
		['MI', 'Michigan'],
		['MN', 'Minnesota'],
		['MO', 'Missouri'],
		['NE', 'Nebraska'],
		['ND', 'North Dakota'],
		['OH', 'Ohio'],
		['SD', 'South Dakota'],
		['WI', 'Wisconsin']
	],
	'East Coast': [
		['AL', 'Alabama'],
		['AR', 'Arkansas'],
		['CT', 'Connecticut'],
		['DE', 'Delaware'],
		['DC', 'District of Columbia'],
		['FL', 'Florida'],
		['GA', 'Georgia'],
		['KY', 'Kentucky'],
		['LA', 'Louisiana'],
		['ME', 'Maine'],
		['MD', 'Maryland'],
		['MA', 'Massachusetts'],
		['MS', 'Mississippi'],
		['NH', 'New Hampshire'],
		['NJ', 'New Jersey'],
		['NY', 'New York'],
		['NC', 'North Carolina'],
		['OK', 'Oklahoma'],
		['PA', 'Pennsylvania'],
		['RI', 'Rhode Island'],
		['SC', 'South Carolina'],
		['TN', 'Tennessee'],
		['TX', 'Texas'],
		['VT', 'Vermont'],
		['VA', 'Virginia'],
		['WV', 'West Virginia']
	]
};

export const US_STATES: readonly { readonly value: string; readonly label: string }[] =
	Object.values(STATES)
		.flat()
		.map(([value, label]) => ({ value, label }))
		.sort((first, second) => first.label.localeCompare(second.label));

const MACRO_REGIONS: readonly Omit<MacroRegionGroup<never>, 'items'>[] = [
	{ name: 'West Coast', title: 'Stays on the West Coast' },
	{ name: 'Midwest', title: 'Stays in the Midwest' },
	{ name: 'East Coast', title: 'Stays on the East Coast' }
];

const OTHER_REGION: Omit<MacroRegionGroup<never>, 'items'> = {
	name: 'More places',
	title: 'More places to stay'
};

const MACRO_BY_STATE = new Map<string, string>(
	Object.entries(STATES).flatMap(([macro, states]) =>
		states.flatMap(([abbreviation, name]): [string, string][] => [
			[abbreviation.toLowerCase(), macro],
			[name.toLowerCase(), macro]
		])
	)
);

function macroRegionNameOf(location: string): string {
	return MACRO_BY_STATE.get(regionOf(location).toLowerCase()) ?? OTHER_REGION.name;
}

export function groupByMacroRegion<T extends LocatedItem>(
	items: readonly T[]
): MacroRegionGroup<T>[] {
	return [...MACRO_REGIONS, OTHER_REGION]
		.map(({ name, title }) => ({
			name,
			title,
			items: staysInMacroRegion(items, name)
		}))
		.filter((group) => group.items.length > 0)
		.sort((first, second) => second.items.length - first.items.length);
}

export function macroRegionNamed(query: string): string | null {
	const wanted = query.trim().toLowerCase();
	const match = [...MACRO_REGIONS, OTHER_REGION].find(({ name }) => name.toLowerCase() === wanted);
	return match?.name ?? null;
}

export function staysInMacroRegion<T extends LocatedItem>(
	items: readonly T[],
	region: string
): T[] {
	return items.filter((item) => macroRegionNameOf(item.location) === region);
}

export function placeAround(
	items: readonly { coords: { lat: number; lon: number } }[]
): FoundPlace | null {
	if (items.length === 0) return null;
	const lats = items.map((item) => item.coords.lat);
	const lons = items.map((item) => item.coords.lon);
	const [west, south, east, north] = [
		Math.min(...lons),
		Math.min(...lats),
		Math.max(...lons),
		Math.max(...lats)
	];
	return { lat: (south + north) / 2, lon: (west + east) / 2, bounds: [west, south, east, north] };
}
