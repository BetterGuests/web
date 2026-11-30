const TYPING = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
const ARROWS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const ATTRIBUTE = 'data-keyboard-nav';

export function isKeyboardNavigation(key: string, typing: boolean): boolean {
	return key === 'Tab' || (!typing && ARROWS.has(key));
}

export function trackKeyboardNavigation(): void {
	const root = document.documentElement;
	window.addEventListener(
		'keydown',
		(event) => {
			const typing = event.target instanceof Element && event.target.matches(TYPING);
			if (isKeyboardNavigation(event.key, typing)) root.setAttribute(ATTRIBUTE, '');
		},
		true
	);
	window.addEventListener(
		'pointerdown',
		() => {
			root.removeAttribute(ATTRIBUTE);
		},
		true
	);
}
