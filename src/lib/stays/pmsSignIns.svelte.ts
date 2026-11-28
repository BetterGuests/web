import { listPmsSignIns } from '#lib/api/pms.ts';

export const pmsSignIns: { ready: string[] } = $state({ ready: [] });

export async function loadPmsSignIns(): Promise<void> {
	try {
		pmsSignIns.ready = await listPmsSignIns();
	} catch {
		return;
	}
}
