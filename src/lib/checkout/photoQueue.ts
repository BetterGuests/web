import type { CashbackBundle, CashbackTask } from '#lib/cashback/types.ts';

const CENTS_PER_DOLLAR = 100;

function isTaskOnTrack(task: CashbackTask): boolean {
	return task.status === 'checking' || task.status === 'approved';
}

export interface QueuedPhoto {
	readonly bundleKey: string;
	readonly bundleLabel: string;
	readonly bundleAmount: number;
	readonly task: CashbackTask;
}

export function photoQueue(bundles: readonly CashbackBundle[]): QueuedPhoto[] {
	return bundles.flatMap((bundle) =>
		bundle.tasks
			.filter((task) => task.status === 'todo')
			.map((task) => ({
				bundleKey: bundle.key,
				bundleLabel: bundle.label,
				bundleAmount: bundle.amount,
				task
			}))
	);
}

export function isBundleOnTrack(bundle: CashbackBundle): boolean {
	return bundle.tasks.every(isTaskOnTrack);
}

export function photosSent(bundles: readonly CashbackBundle[]): { sent: number; total: number } {
	const tasks = bundles.flatMap((bundle) => bundle.tasks);
	return { sent: tasks.filter((task) => task.status !== 'todo').length, total: tasks.length };
}

function bundleOnTrackCents(bundle: CashbackBundle): number {
	if (!bundle.tasks.length) return 0;
	if (bundle.tasks.every((task) => task.share !== undefined)) {
		return bundle.tasks
			.filter(isTaskOnTrack)
			.reduce((sum, task) => sum + Math.round((task.share ?? 0) * CENTS_PER_DOLLAR), 0);
	}
	const cents = Math.round(bundle.amount * CENTS_PER_DOLLAR);
	return Math.floor((cents * bundle.tasks.filter(isTaskOnTrack).length) / bundle.tasks.length);
}

export function onTrackAmount(bundles: readonly CashbackBundle[], cap: number): number {
	const cents = bundles.reduce((sum, bundle) => sum + bundleOnTrackCents(bundle), 0);
	return Math.min(cents / CENTS_PER_DOLLAR, cap);
}

export function isOnTrackApproved(bundles: readonly CashbackBundle[]): boolean {
	const onTrack = bundles.flatMap((bundle) => bundle.tasks).filter(isTaskOnTrack);
	return onTrack.length > 0 && onTrack.every((task) => task.status === 'approved');
}
