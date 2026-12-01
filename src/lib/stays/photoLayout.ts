const PHOTOS_PER_GROUP = 3;

export function isWidePhoto(index: number, count: number): boolean {
	const position = index % PHOTOS_PER_GROUP;
	const isUnpaired = position === 1 && index === count - 1;
	return position === 0 || isUnpaired;
}
