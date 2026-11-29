import { api, apiParsed } from '#lib/api/api.ts';
import { parseDeletionPreview, type DeletionPreview } from '#lib/auth/accountDeletion.ts';

export function previewAccountDeletion(): Promise<DeletionPreview> {
	return apiParsed('/api/v1/account/deletion', {}, parseDeletionPreview);
}

export async function deleteAccountData(): Promise<void> {
	await api('/api/v1/account', { method: 'DELETE' });
}
