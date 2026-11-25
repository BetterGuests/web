import { fetchIsAdmin } from '#lib/api/proofs.ts';

export const adminState: { userId: string; admin: boolean } = $state({ userId: '', admin: false });

export async function refreshAdmin(userId: string | null | undefined): Promise<void> {
	if (!userId) {
		adminState.userId = '';
		adminState.admin = false;
		return;
	}
	if (adminState.userId === userId) return;
	adminState.userId = userId;
	adminState.admin = false;
	try {
		const admin = await fetchIsAdmin();
		if (adminState.userId === userId) adminState.admin = admin;
	} catch {
		adminState.admin = false;
	}
}
