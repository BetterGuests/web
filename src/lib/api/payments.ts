import { api } from '#lib/api/api.ts';
import { readBoolean, readString } from '#lib/api/json.ts';
import { paymentsState, type PaymentsState } from '#lib/stays/paymentsCopy.ts';

export async function getPaymentsState(): Promise<PaymentsState> {
	return paymentsState(readString(await api('/api/v1/hosting/payments'), 'state'));
}

export async function startPaymentsSetup(): Promise<string> {
	const raw = await api('/api/v1/hosting/payments/onboarding', { method: 'POST' });
	const url = readString(raw, 'url');
	if (!url.startsWith('https://')) throw new Error('unexpected address');
	return url;
}

function channelsPath(listingId: string): string {
	return `/api/v1/hosting/listings/${encodeURIComponent(listingId)}/channels`;
}

export async function getChannelsConnected(listingId: string): Promise<boolean> {
	return readBoolean(await api(channelsPath(listingId)), 'connected');
}

export async function connectChannels(listingId: string): Promise<boolean> {
	return readBoolean(await api(channelsPath(listingId), { method: 'POST' }), 'connected');
}
