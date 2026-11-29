import { api } from '#lib/api/api.ts';

const ID_SKIP_PATH = '/api/v1/test/verification/skip';

export async function idSkipAvailable(): Promise<boolean> {
	try {
		await api(ID_SKIP_PATH);
		return true;
	} catch {
		return false;
	}
}

export async function skipIdCheck(): Promise<void> {
	await api(ID_SKIP_PATH, { method: 'POST' });
}
