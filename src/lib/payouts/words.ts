import type { Bank, BankPayout, PayoutSchedule, PendingStay } from './activity.ts';

const STATUS_LABELS: Record<string, string> = {
	pending: 'Scheduled',
	in_transit: 'On the way',
	paid: 'Sent',
	failed: 'Failed',
	canceled: 'Canceled'
};

export function statusLabel(status: string): string {
	return STATUS_LABELS[status] ?? 'Processing';
}

export function arrivalWords(payout: BankPayout, day: string): string {
	if (payout.status === 'paid') return `Arrived ${day}`;
	if (payout.status === 'pending' || payout.status === 'in_transit') return `Expected ${day}`;
	return `Was due ${day}`;
}

export function stayWords(stay: PendingStay, ready: boolean, reviewDay: string): string {
	if (stay.state === 'on_hold') return 'On hold, so not counted above';
	if (stay.state === 'in_review') return `Review closes ${reviewDay}`;
	return ready ? 'Waiting to be sent' : 'Waiting for your payout setup';
}

export function latestFailed(recent: readonly BankPayout[]): boolean {
	return recent[0]?.status === 'failed';
}

export function bankWords(bank: Bank | null): string {
	if (!bank) return 'the bank account you gave Stripe';
	return `${bank.name || 'your bank account'} ending ${bank.last4}`;
}

function listed(items: readonly string[]): string {
	if (items.length < 2) return items.join('');
	return `${items.slice(0, -1).join(', ')} and ${items.at(-1) ?? ''}`;
}

function capitalized(word: string): string {
	return word.charAt(0).toUpperCase() + word.slice(1);
}

function ordinal(day: number): string {
	const teen = day % 100 >= 11 && day % 100 <= 13;
	const suffix = teen ? 'th' : (['th', 'st', 'nd', 'rd'][day % 10] ?? 'th');
	return `${day}${suffix}`;
}

export function sendsAutomatically(schedule: PayoutSchedule): boolean {
	return ['daily', 'weekly', 'monthly'].includes(schedule.interval);
}

export function scheduleWords(schedule: PayoutSchedule): string {
	if (schedule.interval === 'daily') {
		return 'Stripe sends cleared money to your bank every business day.';
	}
	if (schedule.interval === 'weekly' && schedule.weeklyDays.length) {
		return `Stripe sends cleared money to your bank every ${listed(schedule.weeklyDays.map(capitalized))}.`;
	}
	if (schedule.interval === 'monthly' && schedule.monthlyDays.length) {
		return `Stripe sends cleared money to your bank on the ${listed(schedule.monthlyDays.map(ordinal))} of each month.`;
	}
	if (schedule.interval === 'manual') {
		return 'Automatic bank payouts are off for your account, so cleared money stays at Stripe.';
	}
	return 'Stripe sends cleared money to your bank on the schedule set for your account.';
}
