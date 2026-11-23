import { readString } from '#lib/api/json.ts';
import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

window.addEventListener('unhandledrejection', (event) => {
	const reason: unknown = event.reason;
	if (readString(reason, 'name') !== 'ApiError') return;
	event.preventDefault();
	showToast(toastMessage(reason));
});

window.addEventListener('offline', () => {
	showToast(toastMessage({ status: 0 }));
});
