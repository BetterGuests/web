import type { CashbackBundle, RefundSummary, TaskStatus } from '#lib/cashback/types.ts';

export function formatMoney(amount: number): string {
	const whole = Number.isInteger(amount);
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
	if (bundle.tasks.some((t) => t.status === 'checking')) return 'checking';
	if (bundle.tasks.some((t) => t.status === 'retake')) return 'retake';
	return 'todo';
}

export function refundLine({ amount, status }: RefundSummary): string {
	const money = formatMoney(amount);
	if (status === 'succeeded') return `${money} sent to your card`;
	if (status === 'failed') return `${money} refund did not go through`;
	if (status === 'pending') return `${money} on its way to your card`;
	return '';
}
