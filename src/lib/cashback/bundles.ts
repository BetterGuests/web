import type { CashbackBundle, CashbackMoney, TaskStatus } from '#lib/cashback/types.ts';

export function formatMoney(amount: number): string {
	const whole = Number.isInteger(Math.round(amount * 100) / 100);
	return amount.toLocaleString('en-US', {
		style: 'currency',
		currency: 'USD',
		minimumFractionDigits: whole ? 0 : 2,
		maximumFractionDigits: 2
	});
}

export function isBundleDone(bundle: CashbackBundle): boolean {
	return bundle.tasks.every((t) => t.status === 'approved');
}

export function bundleStatus(bundle: CashbackBundle): TaskStatus {
	if (isBundleDone(bundle)) return 'approved';
	if (bundle.tasks.some((t) => t.status === 'rejected')) return 'rejected';
	if (bundle.tasks.some((t) => t.status === 'checking')) return 'checking';
	return 'todo';
}

export type PhotoWindow = 'before' | 'open' | 'closed';

export function photoWindow(money: CashbackMoney, now: Date = new Date()): PhotoWindow {
	if (now < new Date(money.photosOpenAt)) return 'before';
	return now < new Date(money.photosCloseAt) ? 'open' : 'closed';
}

export function isReviewOpen(money: CashbackMoney, now: Date = new Date()): boolean {
	return now < new Date(money.settlesAt);
}

export function formatWhen(iso: string): string {
	const date = new Date(iso);
	return Number.isNaN(date.getTime())
		? ''
		: date.toLocaleString('en-US', {
				month: 'short',
				day: 'numeric',
				hour: 'numeric',
				minute: '2-digit'
			});
}
