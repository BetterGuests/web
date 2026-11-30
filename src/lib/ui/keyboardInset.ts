export interface ViewportBox {
	height: number;
	offsetTop: number;
}

export function keyboardInset(layoutHeight: number, visible: ViewportBox): number {
	return Math.max(0, Math.round(layoutHeight - visible.height - visible.offsetTop));
}

export function watchKeyboardInset(onChange: (inset: number) => void): () => void {
	const viewport = window.visualViewport;
	if (!viewport) return () => undefined;
	const measure = () => {
		onChange(keyboardInset(document.documentElement.clientHeight, viewport));
	};
	viewport.addEventListener('resize', measure);
	viewport.addEventListener('scroll', measure);
	measure();
	return () => {
		viewport.removeEventListener('resize', measure);
		viewport.removeEventListener('scroll', measure);
	};
}
