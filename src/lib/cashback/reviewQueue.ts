import type { CashbackBundle, PendingSubmission, ReviewDecision, TaskStatus } from './types.ts';

export type ReviewQueue =
	| {
			readonly state: 'waiting';
			readonly title: 'Chore photos';
			readonly items: readonly PendingSubmission[];
			readonly summary: string;
	  }
	| { readonly state: 'reviewed'; readonly title: 'Chore photos' };

const OUTCOMES: Readonly<Record<ReviewDecision, string>> = {
	approve: 'accepted. Your guest earns cash back for it.',
	reject: 'rejected. Your guest will see your note.'
};

export function reviewQueue(
	submissions: readonly PendingSubmission[],
	reviewedIds: readonly string[]
): ReviewQueue {
	const items = submissions.filter((item) => !reviewedIds.includes(item.id));
	if (!items.length) return { state: 'reviewed', title: 'Chore photos' };
	const count = items.length === 1 ? '1 photo' : `${items.length} photos`;
	return {
		state: 'waiting',
		title: 'Chore photos',
		items,
		summary: `${count} waiting. Accept the ones that look done so your guest gets their cash back.`
	};
}

export function reviewOutcome(taskLabel: string, decision: ReviewDecision): string {
	return `${taskLabel}: ${OUTCOMES[decision]}`;
}

export type StayPhotos = 'waiting' | 'reviewed' | 'none_sent';

export function stayPhotos(bundles: readonly CashbackBundle[]): StayPhotos {
	const statuses = new Set<TaskStatus>(
		bundles.flatMap((bundle) => bundle.tasks.map((task) => task.status))
	);
	if (statuses.has('checking')) return 'waiting';
	return statuses.has('approved') || statuses.has('rejected') ? 'reviewed' : 'none_sent';
}
