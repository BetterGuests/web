import { readArray, readNumber, readString } from '#lib/api/json.ts';
import type { NearbyPlace } from '#lib/stays/types.ts';

const MIN_PARTIAL_LENGTH = 3;

export interface NearbyCategory {
	readonly id: string;
	readonly keywords: readonly string[];
}

const CATEGORIES: readonly NearbyCategory[] = [
	{
		id: 'drinks',
		keywords: [
			'drink',
			'drinks',
			'bar',
			'bars',
			'cocktail',
			'cocktails',
			'beer',
			'beers',
			'pub',
			'pubs',
			'happy hour',
			'nightlife',
			'taproom',
			'brewery'
		]
	},
	{ id: 'liquor', keywords: ['liquor', 'alcohol', 'wine', 'liquor store'] },
	{ id: 'coffee', keywords: ['coffee', 'cafe', 'cafes', 'café', 'espresso', 'tea'] },
	{
		id: 'food',
		keywords: ['food', 'restaurant', 'restaurants', 'eat', 'breakfast', 'brunch', 'lunch', 'dinner']
	},
	{ id: 'groceries', keywords: ['grocery', 'groceries', 'supermarket'] },
	{ id: 'beaches', keywords: ['beach', 'beaches'] },
	{ id: 'shopping', keywords: ['shopping', 'shops', 'mall'] },
	{ id: 'transit', keywords: ['transit', 'bus stop', 'train station', 'subway'] },
	{ id: 'attractions', keywords: ['attraction', 'attractions', 'sights', 'things to do'] },
	{ id: 'pharmacy', keywords: ['pharmacy', 'drugstore'] },
	{ id: 'gas', keywords: ['gas', 'gas station', 'fuel', 'petrol'] }
];

export function categoryFor(query: string): NearbyCategory | null {
	const term = query.trim().toLowerCase();
	if (!term) return null;
	return (
		CATEGORIES.find((category) =>
			category.keywords.some(
				(keyword) =>
					keyword === term || (term.length >= MIN_PARTIAL_LENGTH && keyword.startsWith(term))
			)
		) ?? null
	);
}

export function placesFromResponse(body: unknown): NearbyPlace[] {
	return readArray(body, 'places').flatMap((item) => {
		const id = readString(item, 'id');
		const name = readString(item, 'name');
		if (!id || !name) return [];
		return [
			{
				id,
				name,
				detail: readString(item, 'detail'),
				lat: readNumber(item, 'lat'),
				lon: readNumber(item, 'lon'),
				distanceKm: readNumber(item, 'distance_km')
			}
		];
	});
}
