const SAFETY_ITEMS: readonly { amenity: string; fact: string }[] = [
	{ amenity: 'Smoke detector', fact: 'Smoke alarm' },
	{ amenity: 'Carbon monoxide detector', fact: 'Carbon monoxide alarm' },
	{ amenity: 'Fire extinguisher', fact: 'Fire extinguisher' },
	{ amenity: 'First aid kit', fact: 'First aid kit' }
];

export function safetyFacts(amenities: readonly string[]): string[] {
	return SAFETY_ITEMS.filter(({ amenity }) => amenities.includes(amenity)).map(({ fact }) => fact);
}
