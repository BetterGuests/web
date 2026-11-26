import type { ToastOptions, ToastState } from '#lib/ui/types.ts';

const DEFAULT_MS = 5000;
const MAX_VISIBLE = 3;
const HTTP_SERVER_ERROR = 500;

export const toasts: ToastState = $state({ items: [] });

let nextId = 1;

export function dismissToast(id: number): void {
	toasts.items = toasts.items.filter((item) => item.id !== id);
}

export function undoToast(id: number): void {
	const item = toasts.items.find((entry) => entry.id === id);
	dismissToast(id);
	item?.undo?.();
}

export function showToast(
	message: string,
	{ tone = 'error', ms = DEFAULT_MS, action, image, check, badge, undo }: ToastOptions = {}
): number {
	const duplicate = toasts.items.find((item) => item.message === message);
	if (duplicate) {
		toasts.items = toasts.items.map((item) =>
			item === duplicate ? { ...item, image, check, badge, undo } : item
		);
		return duplicate.id;
	}
	const id = nextId++;
	toasts.items = [...toasts.items, { id, message, tone, action, image, check, badge, undo }].slice(
		-MAX_VISIBLE
	);
	setTimeout(() => {
		dismissToast(id);
	}, ms);
	return id;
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
