import { api } from '#lib/api/api.ts';
import { parseTrustStatus, type TrustStatus } from './status.ts';

export { type TrustStatus } from './status.ts';

export async function getTrustStatus(): Promise<TrustStatus> {
	return parseTrustStatus(await api('/api/v1/trust/status'));
}

export async function syncVerifiedPhone(): Promise<TrustStatus> {
	return parseTrustStatus(await api('/api/v1/trust/phone', { method: 'POST' }));
}

export async function acceptAgreement(version: string): Promise<TrustStatus> {
	return parseTrustStatus(
		await api('/api/v1/trust/agreement', { method: 'POST', body: { version } })
	);
}
