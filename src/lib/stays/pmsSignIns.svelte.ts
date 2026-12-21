import { forgetPmsToken, listPmsProviders } from '#lib/api/pms.ts';

export const pmsSignIns: { ready: string[]; saved: string[] } = $state({ ready: [], saved: [] });

export async function loadPmsSignIns(): Promise<void> {
	try {
		const state = await listPmsProviders();
		pmsSignIns.ready = state.signIn;
		pmsSignIns.saved = state.saved;
	} catch {
		return;
	}
}

export async function forgetSavedToken(provider: string): Promise<void> {
	await forgetPmsToken(provider);
	pmsSignIns.saved = pmsSignIns.saved.filter((entry) => entry !== provider);
}
