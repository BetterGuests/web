export interface Chore {
	key: string;
	label: string;
	note: string;
	photoKey: string;
	photoUrl: string;
}

export interface ChoreGroup {
	key: string;
	label: string;
	amount: string;
	chores: Chore[];
}

export const MAX_CHORES_PER_GROUP = 10;
export const MAX_CHORE_LABEL = 80;
export const MAX_CHORE_NOTE = 500;
export const MAX_GROUP_CENTS = 1_000_000;

const CENTS_PER_DOLLAR = 100;
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

export function amountCents(input: string): number | null {
	const text = input.trim().replace(/^\$/, '').replaceAll(',', '');
	if (text === '') return 0;
	if (!AMOUNT_PATTERN.test(text)) return null;
	const cents = Math.round(Number(text) * CENTS_PER_DOLLAR);
	return cents <= MAX_GROUP_CENTS ? cents : null;
}

export function amountInput(cents: number): string {
	const dollars = cents / CENTS_PER_DOLLAR;
	return Number.isInteger(dollars) ? String(dollars) : dollars.toFixed(2);
}

export function offeredGroups(groups: readonly ChoreGroup[], cleaningFeeCents = 0): ChoreGroup[] {
	return groups.filter(
		(group) =>
			(cleaningFeeCents > 0 || (amountCents(group.amount) ?? 0) > 0) && group.chores.length > 0
	);
}

export function choreCount(groups: readonly ChoreGroup[]): number {
	return groups.reduce((count, group) => count + group.chores.length, 0);
}

export function totalCents(groups: readonly ChoreGroup[]): number {
	return offeredGroups(groups).reduce((sum, group) => sum + (amountCents(group.amount) ?? 0), 0);
}

export function planProblem(groups: readonly ChoreGroup[], cleaningFeeCents = 0): string {
	if (cleaningFeeCents > 0 && choreCount(groups) === 0)
		return 'Keep at least one chore, or remove the cleaning fee first.';
	for (const group of groups) {
		const cents = amountCents(group.amount);
		if (cents === null) return `${group.label}: enter cash back from $0 to $10,000.`;
		if (cleaningFeeCents === 0 && cents > 0 && group.chores.length === 0)
			return `${group.label}: add a chore or set its cash back to $0.`;
		if (group.chores.some((chore) => chore.label.trim() === ''))
			return `${group.label}: name every chore.`;
	}
	return '';
}

export function newChore(): Chore {
	return { key: '', label: '', note: '', photoKey: '', photoUrl: '' };
}

export function copyPlan(groups: readonly ChoreGroup[]): ChoreGroup[] {
	return groups.map((group) => ({ ...group, chores: group.chores.map((chore) => ({ ...chore })) }));
}
