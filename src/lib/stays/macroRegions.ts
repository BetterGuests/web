import { regionOf } from '#lib/stays/cities.ts';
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
			items: items.filter((item) => macroRegionNameOf(item.location) === name)
		}))
		.filter((group) => group.items.length > 0);
}
