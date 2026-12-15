export interface Ledge {
	x: number;
	y: number;
	half: number;
}

export type StageId =
	'tahoe' | 'canyon' | 'newyork' | 'florida' | 'alaska' | 'yellowstone' | 'texas';

export interface Stage {
	id: StageId;
	name: string;
	half: number;
	perches: readonly Ledge[];
}

export const STAGES: readonly [Stage, ...Stage[]] = [
	{
		id: 'tahoe',
		name: 'LAKE TAHOE',
		half: 112,
		perches: [
			{ x: -66, y: -43, half: 27 },
			{ x: 66, y: -43, half: 27 },
			{ x: 0, y: -84, half: 25 }
		]
	},
	{
		id: 'canyon',
		name: 'GRAND CANYON',
		half: 96,
		perches: [
			{ x: -64, y: -40, half: 26 },
			{ x: 4, y: -76, half: 24 },
			{ x: 72, y: -110, half: 22 }
		]
	},
	{
		id: 'newyork',
		name: 'NEW YORK CITY',
		half: 132,
		perches: [
			{ x: -88, y: -44, half: 22 },
			{ x: 88, y: -44, half: 22 },
			{ x: -40, y: -86, half: 18 },
			{ x: 40, y: -86, half: 18 }
		]
	},
	{
		id: 'florida',
		name: 'MIAMI BEACH',
		half: 142,
		perches: [{ x: 0, y: -42, half: 52 }]
	},
	{
		id: 'alaska',
		name: 'DENALI, ALASKA',
		half: 94,
		perches: [
			{ x: -108, y: -34, half: 24 },
			{ x: 108, y: -34, half: 24 },
			{ x: 0, y: -62, half: 36 }
		]
	},
	{
		id: 'yellowstone',
		name: 'YELLOWSTONE',
		half: 118,
		perches: [
			{ x: -52, y: -44, half: 34 },
			{ x: 52, y: -44, half: 34 }
		]
	},
	{
		id: 'texas',
		name: 'WEST TEXAS',
		half: 128,
		perches: []
	}
];

export function stageAt(index: number): Stage {
	return STAGES[index % STAGES.length] ?? STAGES[0];
}

export const stageForMatch = (match: number): number => (match - 1) % STAGES.length;
