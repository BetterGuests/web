export function movedTo<T>(items: readonly T[], from: number, to: number): T[] {
	if (from === to || from < 0 || from >= items.length) return [...items];
	const target = Math.max(0, Math.min(to, items.length - 1));
	const next = [...items];
	next.splice(target, 0, ...next.splice(from, 1));
	return next;
}

export function sameOrder(first: readonly string[], second: readonly string[]): boolean {
	return first.length === second.length && first.every((id, index) => id === second[index]);
}

export function photoBadge(index: number): string {
	return index === 0 ? '1 · Cover' : String(index + 1);
}
