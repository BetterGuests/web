// Progressive guest verification (server: /api/v1/trust/*). The server
// decides everything; these calls only read and report.
import { api } from '#lib/api/api.ts';
import { parseTrustStatus, type TrustStatus } from './status.ts';

export { basicsPath, parseTrustStatus, type TrustStatus } from './status.ts';

export async function getTrustStatus(): Promise<TrustStatus> {
	return parseTrustStatus(await api('/api/v1/trust/status'));
}

// After Clerk verifies the number, the server reads it from Clerk itself.
// Nothing about the number is sent from here.
export async function syncVerifiedPhone(): Promise<TrustStatus> {
	return parseTrustStatus(await api('/api/v1/trust/phone', { method: 'POST' }));
}

export async function acceptAgreement(version: string): Promise<TrustStatus> {
	return parseTrustStatus(
		await api('/api/v1/trust/agreement', { method: 'POST', body: { version } })
	);
}
