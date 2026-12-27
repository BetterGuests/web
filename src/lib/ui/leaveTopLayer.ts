const COVER = '0 0 0 100vmax rgba(21, 18, 15, 0.6)';
const ABOVE_PAGE = '1000';

export async function outsideTopLayer<T>(
	inside: Element | undefined,
	work: () => Promise<T>
): Promise<T> {
	const dialog = inside?.closest('dialog');
	if (!dialog?.matches(':modal')) return work();

	let ignored = 0;
	const ignoreClose = (event: Event) => {
		if (event.target !== dialog || ignored === 0) return;
		ignored -= 1;
		event.stopImmediatePropagation();
	};
	const swap = (show: () => void) => {
		ignored += 1;
		dialog.close();
		show();
	};
	const { boxShadow, zIndex, animation } = dialog.style;

	dialog.addEventListener('close', ignoreClose, { capture: true });
	dialog.style.boxShadow = COVER;
	dialog.style.zIndex = ABOVE_PAGE;
	dialog.style.animation = 'none';
	swap(() => {
		dialog.show();
	});
	try {
		return await work();
	} finally {
		if (dialog.open) {
			swap(() => {
				dialog.showModal();
			});
		}
		dialog.style.boxShadow = boxShadow;
		dialog.style.zIndex = zIndex;
		setTimeout(() => {
			dialog.style.animation = animation;
			dialog.removeEventListener('close', ignoreClose, { capture: true });
		}, 500);
	}
}
