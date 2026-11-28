import { showBanner } from '#lib/notifications/banners.svelte.ts';
import type { ToastOptions, ToastState } from '#lib/ui/types.ts';

const DEFAULT_MS = 5000;
const MAX_VISIBLE = 3;
const HTTP_SERVER_ERROR = 500;
const CONFIRMATION_ICON = '/icons/desk-bell.webp';

export const toasts: ToastState = $state({ items: [] });

let nextId = 1;

export function dismissToast(id: number): void {
	toasts.items = toasts.items.filter((item) => item.id !== id);
}

export function showToast(
	message: string,
	{ tone = 'error', ms, action, image, check, undo }: ToastOptions = {}
): void {
	if (tone === 'info') {
		showBanner({
			title: message,
			body: '',
			icon: image ?? CONFIRMATION_ICON,
			action: action?.label,
			href: action?.href,
			check,
			undo,
			ms
		});
		return;
	}
	if (toasts.items.some((item) => item.message === message)) return;
	const id = nextId++;
	toasts.items = [...toasts.items, { id, message }].slice(-MAX_VISIBLE);
	setTimeout(() => {
		dismissToast(id);
	}, ms ?? DEFAULT_MS);
}

export function toastMessage(error: unknown): string {
	if (error && typeof error === 'object' && 'status' in error) {
		const status = Number(error.status);
		if (status === 0) return 'You seem to be offline. Check your connection and try again.';
		if (status >= HTTP_SERVER_ERROR) return 'Something broke on our side. Try again in a moment.';
		if (status === 401) return 'Please sign in to do that.';
		if (status === 403) return 'You do not have access to that.';
		if (status === 404) return 'We could not find that.';
		if (status === 429) return 'Too many requests. Give it a moment.';
	}
	if (error instanceof Error && error.message) return error.message;
	return 'Something went wrong. Try again.';
}
