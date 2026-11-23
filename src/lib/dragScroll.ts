import type { Action } from 'svelte/action';

const DRAG_THRESHOLD_PX = 5;

export const dragScroll: Action<HTMLElement> = (node) => {
	let down = false;
	let moved = false;
	let startX = 0;
	let startLeft = 0;

	function handleDown(event: PointerEvent) {
		if (event.pointerType !== 'mouse' || event.button !== 0) return;
		down = true;
		moved = false;
		startX = event.clientX;
		startLeft = node.scrollLeft;
	}

	function handleMove(event: PointerEvent) {
		if (!down) return;
		const delta = event.clientX - startX;
		if (!moved) {
			if (Math.abs(delta) < DRAG_THRESHOLD_PX) return;
			moved = true;
			node.setPointerCapture(event.pointerId);
			node.style.scrollSnapType = 'none';
			node.dataset.dragging = '';
		}
		node.scrollLeft = startLeft - delta;
	}

	function handleUp(event: PointerEvent) {
		if (!down) return;
		down = false;
		if (!moved) return;
		if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
		node.style.scrollSnapType = '';
		delete node.dataset.dragging;
	}

	function handleClick(event: MouseEvent) {
		if (!moved) return;
		moved = false;
		event.preventDefault();
		event.stopPropagation();
	}

	node.addEventListener('pointerdown', handleDown);
	node.addEventListener('pointermove', handleMove);
	node.addEventListener('pointerup', handleUp);
	node.addEventListener('pointercancel', handleUp);
	node.addEventListener('click', handleClick, true);

	return {
		destroy() {
			node.removeEventListener('pointerdown', handleDown);
			node.removeEventListener('pointermove', handleMove);
			node.removeEventListener('pointerup', handleUp);
			node.removeEventListener('pointercancel', handleUp);
			node.removeEventListener('click', handleClick, true);
		}
	};
};
