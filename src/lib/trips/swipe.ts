export type Verdict = 'accept' | 'reject';

export const MAX_DECLINE_REASON = 500;

const COMMIT_SHARE = 0.35;
const MAX_COMMIT_PX = 140;

export function commitDistance(width: number): number {
	return Math.min(MAX_COMMIT_PX, width * COMMIT_SHARE);
}

export function verdictFor(offset: number, width: number): Verdict | null {
	if (width <= 0 || Math.abs(offset) < commitDistance(width)) return null;
	return offset > 0 ? 'accept' : 'reject';
}

export function queueOrder<T extends { readonly id: string }>(
	items: readonly T[],
	skipped: readonly string[]
): T[] {
	const fresh = items.filter((item) => !skipped.includes(item.id));
	const later = skipped.flatMap((id) => items.filter((item) => item.id === id));
	return [...fresh, ...later];
}
