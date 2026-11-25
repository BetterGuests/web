import type { Wishlist } from '#lib/stays/types.ts';

export function savedStayIds(lists: readonly Wishlist[]): string[] {
	return [...new Set(lists.flatMap((list) => list.stayIds))];
}
