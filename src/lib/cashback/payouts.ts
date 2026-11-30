import { api } from '#lib/api/api.ts';
import { readBoolean, readNumber, readString } from '#lib/api/json.ts';
import type { FetchOptions } from '#lib/cashback/types.ts';
import { readPayoutActivity, type PayoutActivity } from '#lib/payouts/activity.ts';
import { readStayPayout, type StayPayout } from '#lib/payouts/stay.ts';

export interface PayoutStatus {
	readonly hasAccount: boolean;
	readonly ready: boolean;
	readonly feePercent: number;
	readonly feeFixedCents: number;
}

export async function getPayoutStatus(options: FetchOptions = {}): Promise<PayoutStatus> {
	const raw = await api('/api/v1/hosting/payouts', { fetch: options.fetch });
	return {
		hasAccount: readBoolean(raw, 'has_account'),
		ready: readBoolean(raw, 'ready'),
		feePercent: readNumber(raw, 'fee_percent'),
		feeFixedCents: readNumber(raw, 'fee_fixed_cents')
	};
}

export async function getPayoutActivity(options: FetchOptions = {}): Promise<PayoutActivity> {
	return readPayoutActivity(
		await api('/api/v1/hosting/payouts/activity', { fetch: options.fetch })
	);
}

export async function getStayPayout(
	bookingId: string,
	options: FetchOptions = {}
): Promise<StayPayout | null> {
	return readStayPayout(
		await api(`/api/v1/hosting/payouts/bookings/${encodeURIComponent(bookingId)}`, {
			fetch: options.fetch
		})
	);
}

export async function startPayoutOnboarding(): Promise<string> {
	const raw = await api('/api/v1/hosting/payouts/onboarding', { method: 'POST' });
	return readString(raw, 'url');
}
