import { showToast, toastMessage } from '#lib/toast.svelte.js';

window.addEventListener('unhandledrejection', (event) => {
	const reason = event.reason;
	if (reason?.name !== 'ApiError') return;
	event.preventDefault();
	showToast(toastMessage(reason));
});

window.addEventListener('offline', () => showToast(toastMessage({ status: 0 })));
