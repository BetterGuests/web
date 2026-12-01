const KEYBOARD_MIN_PX = 120;
const ZOOM_TOLERANCE = 1.01;
const OPEN_ATTRIBUTE = 'data-keyboard-open';
const UNTYPED_INPUTS = new Set([
	'button',
	'checkbox',
	'color',
	'file',
	'hidden',
	'image',
	'radio',
	'range',
	'reset',
	'submit'
]);

export interface FocusTarget {
	tagName: string;
	type?: string;
	isContentEditable?: boolean;
}

export interface VisibleArea {
	height: number;
	scale: number;
}

export function isTypingTarget(target: FocusTarget | null): boolean {
	if (!target) return false;
	if (target.isContentEditable) return true;
	if (target.tagName === 'TEXTAREA' || target.tagName === 'IFRAME') return true;
	return target.tagName === 'INPUT' && !UNTYPED_INPUTS.has(target.type ?? 'text');
}

export function keyboardIsOpen(
	layoutHeight: number,
	visible: VisibleArea,
	typing: boolean
): boolean {
	if (!typing || visible.scale > ZOOM_TOLERANCE) return false;
	return layoutHeight - visible.height > KEYBOARD_MIN_PX;
}

export function watchKeyboardViewport(): () => void {
	const viewport = window.visualViewport;
	if (!viewport) return () => undefined;
	const root = document.documentElement;
	let frame = 0;

	const revealInDialog = (field: Element | null) => {
		if (field?.closest('dialog')) field.scrollIntoView({ block: 'nearest' });
	};

	const settlePan = () => {
		if (root.scrollHeight > root.clientHeight) return;
		if (window.scrollY > 0 || viewport.offsetTop > 0) window.scrollTo(0, 0);
	};

	const sync = () => {
		const focused = document.activeElement as HTMLElement | null;
		const typing = isTypingTarget(focused);
		const open = keyboardIsOpen(root.clientHeight, viewport, typing);
		const opening = open && !root.hasAttribute(OPEN_ATTRIBUTE);
		root.toggleAttribute(OPEN_ATTRIBUTE, open);
		if (open) {
			root.style.setProperty('--viewport-height', `${viewport.height}px`);
			root.style.setProperty('--viewport-top', `${viewport.offsetTop}px`);
			if (opening)
				requestAnimationFrame(() => {
					revealInDialog(focused);
				});
			return;
		}
		root.style.removeProperty('--viewport-height');
		root.style.removeProperty('--viewport-top');
		if (!typing) settlePan();
	};

	const schedule = () => {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(sync);
	};

	viewport.addEventListener('resize', schedule);
	viewport.addEventListener('scroll', schedule);
	document.addEventListener('focusin', schedule);
	document.addEventListener('focusout', schedule);
	return () => {
		cancelAnimationFrame(frame);
		viewport.removeEventListener('resize', schedule);
		viewport.removeEventListener('scroll', schedule);
		document.removeEventListener('focusin', schedule);
		document.removeEventListener('focusout', schedule);
		root.removeAttribute(OPEN_ATTRIBUTE);
	};
}
