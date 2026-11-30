export function wishlistCover(
	stayIds: readonly string[],
	photosByStay: Readonly<Record<string, string | undefined>>
): string | undefined {
	return stayIds.map((id) => photosByStay[id]).find(Boolean);
}
