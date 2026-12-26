import { listHostListings } from '#lib/api/hosting.ts';
import { getHostPaymentsStage } from '#lib/api/hostPayments.ts';

export const hostState: { userId: string; hosting: boolean; payments: boolean } = $state({
	userId: '',
	hosting: false,
	payments: false
});

export async function refreshHosting(userId: string | null | undefined): Promise<void> {
	const next = userId ?? '';
	if (hostState.userId !== next) {
		hostState.userId = next;
		hostState.hosting = false;
		hostState.payments = false;
	}
	if (!next) return;
	await refreshPublished(next);
}

async function refreshPublished(userId: string): Promise<void> {
	try {
		const listings = await listHostListings();
		if (hostState.userId === userId) {
			hostState.hosting = listings.some((listing) => listing.published);
		}
	} catch {
		return;
	}
}

export async function refreshPayments(userId: string | null | undefined): Promise<void> {
	if (!userId) return;
	try {
		const stage = await getHostPaymentsStage();
		if (hostState.userId === userId) hostState.payments = stage !== 'off';
	} catch {
		return;
	}
}
