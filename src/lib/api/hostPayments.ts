import { api, failureOf } from '#lib/api/api.ts';
import { hostPaymentsStage, signUpLink, type HostPaymentsStage } from '#lib/stays/hostPayments.ts';
import { toHostPayout, toHostPayouts, type HostPayout } from '#lib/stays/hostPayouts.ts';

const PAYMENTS_PATH = '/api/v1/hosting/payments';
const NOT_FOUND = 404;

export async function getHostPaymentsStage(): Promise<HostPaymentsStage> {
	return hostPaymentsStage(await api(PAYMENTS_PATH));
}

export async function startPaymentsSignUp(): Promise<string> {
	return signUpLink(await api(`${PAYMENTS_PATH}/sign-up`, { method: 'POST' }));
}

export async function getHostPayouts(): Promise<HostPayout[]> {
	return toHostPayouts(await api(`${PAYMENTS_PATH}/payouts`));
}

export async function getHostPayout(bookingId: string): Promise<HostPayout | undefined> {
	try {
		return toHostPayout(await api(`${PAYMENTS_PATH}/payouts/${encodeURIComponent(bookingId)}`));
	} catch (error) {
		if (failureOf(error).status === NOT_FOUND) return undefined;
		throw error;
	}
}

export async function openBankDetails(): Promise<string> {
	return signUpLink(await api(`${PAYMENTS_PATH}/bank-details`, { method: 'POST' }));
}
