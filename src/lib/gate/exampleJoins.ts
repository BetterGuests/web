export interface ExampleJoin {
	readonly city: string;
	readonly lat: number;
	readonly lon: number;
}

export const EXAMPLE_JOINS: readonly [ExampleJoin, ...ExampleJoin[]] = [
	{ city: 'Austin', lat: 30.27, lon: -97.74 },
	{ city: 'Seattle', lat: 47.61, lon: -122.33 },
	{ city: 'Miami', lat: 25.76, lon: -80.19 },
	{ city: 'Denver', lat: 39.74, lon: -104.99 },
	{ city: 'New York', lat: 40.71, lon: -74.01 },
	{ city: 'Phoenix', lat: 33.45, lon: -112.07 },
	{ city: 'Nashville', lat: 36.16, lon: -86.78 },
	{ city: 'San Diego', lat: 32.72, lon: -117.16 }
];

export function exampleJoinAt(turn: number): { join: ExampleJoin; from: ExampleJoin } {
	const at = (index: number) => EXAMPLE_JOINS[index % EXAMPLE_JOINS.length] ?? EXAMPLE_JOINS[0];
	return { join: at(turn), from: at(turn + EXAMPLE_JOINS.length - 1) };
}

export function exampleJoinMessage({ city }: ExampleJoin): string {
	return `Example: a new guest joins from ${city}`;
}
