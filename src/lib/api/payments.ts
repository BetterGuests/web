import { api } from '#lib/api/api.ts';
import { readBoolean, readField, readString } from '#lib/api/json.ts';
import {
	readForm,
	readOnFile,
	toWire,
	type OnFile,
	type PayoutForm
} from '#lib/payouts/application.ts';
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

export async function getPayoutApplication(): Promise<{ form: PayoutForm; onFile: OnFile }> {
	const raw = await api('/api/v1/hosting/payments/application');
	return {
		form: readForm(readField(raw, 'application')),
		onFile: readOnFile(readField(raw, 'on_file'))
	};
}

export async function savePayoutApplication(form: PayoutForm): Promise<PaymentsState> {
	const raw = await api('/api/v1/hosting/payments/application', {
		method: 'PUT',
		body: toWire(form)
	});
	return paymentsState(readString(raw, 'state'));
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
