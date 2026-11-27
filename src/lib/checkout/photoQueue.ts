import type { CashbackBundle, CashbackTask } from '#lib/cashback/types.ts';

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
	return bundle.tasks.every((task) => task.status === 'checking' || task.status === 'approved');
}

export function photosSent(bundles: readonly CashbackBundle[]): { sent: number; total: number } {
	const tasks = bundles.flatMap((bundle) => bundle.tasks);
	return { sent: tasks.filter((task) => task.status !== 'todo').length, total: tasks.length };
}

export function onTrackAmount(bundles: readonly CashbackBundle[], cap: number): number {
	const total = bundles.filter(isBundleOnTrack).reduce((sum, bundle) => sum + bundle.amount, 0);
	return Math.min(total, cap);
}
