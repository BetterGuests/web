import { signedInNow } from '#lib/api/api.ts';
import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
import { browserClerk } from '#lib/auth/clerk.ts';
import type { SaveDialogState, SaveOptions } from '#lib/stays/types.ts';
import { isSaved, removeFromAllWishlists, wishlistsReady } from '#lib/stays/wishlists.svelte.ts';
import { showToast } from '#lib/ui/toast.svelte.ts';

export const saveDialog: SaveDialogState = $state({
	isOpen: false,
	stayId: null,
	image: null,
	session: 0
});

let onSaved: (() => void) | null = null;

export function openSaveToWishlist(stayId: string, { onsaved, image }: SaveOptions = {}): void {
	onSaved = onsaved ?? null;
	saveDialog.stayId = stayId;
	saveDialog.image = image ?? null;
	saveDialog.session += 1;
	saveDialog.isOpen = true;
}

export function closeSaveToWishlist(): void {
	saveDialog.isOpen = false;
}

export function notifySaved(): void {
	const callback = onSaved;
	onSaved = null;
	callback?.();
}

export async function toggleSavedStay(stayId: string, options?: SaveOptions): Promise<boolean> {
	const signedIn = signedInNow();
	const shownSaved = isSaved(stayId);
	if (!signedIn && !(await requestSignIn())) return false;
	if (!(await wishlistsReady(browserClerk()?.user?.id))) return false;
	if (isSaved(stayId) && (signedIn || shownSaved)) {
		const undo = removeFromAllWishlists(stayId);
		showToast('Removed from your wishlists', { tone: 'info', image: options?.image, undo });
		return false;
	}
	openSaveToWishlist(stayId, options);
	return false;
}
