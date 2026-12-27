import { showBanner } from '#lib/notifications/banners.svelte.ts';
import type { ToastOptions, ToastState } from '#lib/ui/types.ts';

const DEFAULT_MS = 5000;
const MAX_VISIBLE = 3;
const HTTP_SERVER_ERROR = 500;
export const CONFIRMATION_ICON = '/icons/desk-bell.webp';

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
		if (status === 0) return 'You are offline. Check your connection.';
		if (status >= HTTP_SERVER_ERROR)
			return 'Our servers hit a problem. Wait a minute, then try again.';
		if (status === 401) return 'Sign in to do that.';
		if (status === 403) return 'You do not have access to that.';
		if (status === 404) return 'We could not find that.';
		if (status === 429) return 'Too many requests. Wait a moment.';
	}
	if (error instanceof Error && error.message) return error.message;
	return 'That didn’t go through. Check your connection, then try again.';
}
