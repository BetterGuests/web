import type { Attachment } from 'svelte/attachments';
import { prefersReducedMotion } from './motion.ts';
import { pullsSheetDown } from './pullSheet.ts';
import { FLING_VELOCITY, releaseVelocity, type DragSample } from './sheetRelease.ts';

const PHONE_QUERY = '(max-width: 720px)';
const DISMISS_DISTANCE = 96;
const FLING_DISTANCE = 24;
const DECIDE_DISTANCE = 8;
const SETTLE_MS = 220;
const RESET_AFTER_MS = 600;
const OWN_GESTURES =
	'input, textarea, select, [role="application"], [role="slider"], .maplibregl-map';

export function dismisses(distance: number, velocity: number): boolean {
	return distance > DISMISS_DISTANCE || (distance > FLING_DISTANCE && velocity > FLING_VELOCITY);
}

interface Options {
	ondismiss: () => unknown;
	handle?: string;
	page?: boolean;
}

function scrolledAbove(target: Element, node: HTMLElement): number {
	let total = 0;
	for (let element: Element | null = target; element; element = element.parentElement) {
		total += element.scrollTop;
		if (element === node) break;
	}
	return total;
}

function startsDrag(target: EventTarget | null, node: HTMLElement, handle?: string): boolean {
	if (!(target instanceof Element) || target.closest(OWN_GESTURES)) return false;
	const dialog = target.closest('dialog');
	if (dialog && dialog !== node && node.contains(dialog)) return false;
	return !handle || target.closest(handle) !== null;
}

export function swipeDismiss({
	ondismiss,
	handle,
	page = false
}: Options): Attachment<HTMLElement> {
	return (node) => {
		let start: { x: number; y: number; target: Element } | null = null;
		let pulling = false;
		let distance = 0;
		let samples: DragSample[] = [];
		let reset: ReturnType<typeof setTimeout> | undefined;

		const offset = (pixels: number): Keyframe =>
			page ? { top: `${pixels}px` } : { translate: `0 ${pixels}px` };

		const clear = () => {
			node.style.removeProperty(page ? 'top' : 'translate');
			if (page) node.style.removeProperty('position');
		};

		const settle = () => {
			if (distance && !prefersReducedMotion()) {
				node.animate([offset(distance), offset(0)], {
					duration: SETTLE_MS,
					easing: 'ease-out'
				});
			}
			clear();
		};

		const begin = (event: TouchEvent) => {
			const touch = event.touches[0];
			start = null;
			pulling = false;
			distance = 0;
			samples = [];
			if (!touch || event.touches.length > 1 || !matchMedia(PHONE_QUERY).matches) return;
			if (!startsDrag(event.target, node, handle)) return;
			start = { x: touch.clientX, y: touch.clientY, target: event.target as Element };
		};

		const move = (event: TouchEvent) => {
			const touch = event.touches[0];
			if (!start || !touch) return;
			const across = touch.clientX - start.x;
			const down = touch.clientY - start.y;
			if (!pulling) {
				const scrolled = scrolledAbove(start.target, node) + (page ? window.scrollY : 0);
				const downward = pullsSheetDown(across, down, scrolled);
				if (Math.max(Math.abs(across), Math.abs(down)) < DECIDE_DISTANCE) {
					if (downward && event.cancelable) event.preventDefault();
					return;
				}
				if (!downward) {
					start = null;
					return;
				}
				pulling = true;
			}
			if (event.cancelable) event.preventDefault();
			distance = Math.max(0, down);
			samples.push({ y: touch.clientY, time: event.timeStamp });
			if (page) {
				node.style.position = 'relative';
				node.style.top = `${distance}px`;
			} else node.style.translate = `0 ${distance}px`;
		};

		const end = (event: TouchEvent) => {
			if (!pulling) return;
			start = null;
			pulling = false;
			const released = releaseVelocity(samples, event.timeStamp);
			if (event.type === 'touchend' && dismisses(distance, released) && ondismiss() !== false) {
				reset = setTimeout(clear, RESET_AFTER_MS);
				return;
			}
			settle();
		};

		node.addEventListener('touchstart', begin, { passive: true });
		node.addEventListener('touchmove', move, { passive: false });
		node.addEventListener('touchend', end);
		node.addEventListener('touchcancel', end);
		return () => {
			clearTimeout(reset);
			node.removeEventListener('touchstart', begin);
			node.removeEventListener('touchmove', move);
			node.removeEventListener('touchend', end);
			node.removeEventListener('touchcancel', end);
		};
	};
}
