const DEFAULT_MS = 5000;
const MAX_VISIBLE = 3;

/** @typedef {{id: number, message: string, tone: 'error' | 'info'}} ToastItem */

/** @type {{items: ToastItem[]}} */
export const toasts = $state({ items: [] });

let nextId = 1;

/** @param {number} id */
export function dismissToast(id) {
	toasts.items = toasts.items.filter((item) => item.id !== id);
}

/**
 * @param {string} message
 * @param {{tone?: 'error' | 'info', ms?: number}} [options]
 */
export function showToast(message, { tone = 'error', ms = DEFAULT_MS } = {}) {
	const duplicate = toasts.items.find((item) => item.message === message);
	if (duplicate) return duplicate.id;
	const id = nextId++;
	toasts.items = [...toasts.items, { id, message, tone }].slice(-MAX_VISIBLE);
	setTimeout(() => dismissToast(id), ms);
	return id;
}

/** @param {unknown} error */
export function toastMessage(error) {
	if (error && typeof error === 'object' && 'status' in error) {
		const status = Number(error.status);
		if (status === 0) return 'You seem to be offline. Check your connection and try again.';
		if (status >= 500) return 'Something broke on our side. Try again in a moment.';
		if (status === 401) return 'Please sign in to do that.';
		if (status === 403) return 'You do not have access to that.';
		if (status === 404) return 'We could not find that.';
		if (status === 429) return 'Too many requests. Give it a moment.';
	}
	if (error instanceof Error && error.message) return error.message;
	return 'Something went wrong. Try again.';
}
