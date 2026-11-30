export function showDialog(dialog: HTMLDialogElement): void {
	dialog.showModal();
	const focused = document.activeElement;
	if (!(focused instanceof HTMLElement) || !focused.matches('[data-close-button]')) return;
	dialog.tabIndex = -1;
	dialog.style.outline = 'none';
	dialog.focus({ preventScroll: true });
}
