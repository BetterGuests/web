import type { ActionReturn } from 'svelte/action';
import { cubicIn, cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';
import type { StepParams } from '#lib/ui/types.ts';

export const prefersReducedMotion = (): boolean =>
	typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const motionMs = (ms: number): number => (prefersReducedMotion() ? 0 : ms);

export const cssMs = (name: string, fallback: number): number => {
	if (typeof document === 'undefined') return fallback;
	const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	const parsed = Number.parseFloat(raw);
	if (Number.isNaN(parsed)) return fallback;
	return raw.endsWith('ms') ? parsed : parsed * 1000;
};

export const cssNumber = (name: string, fallback: number): number => {
	if (typeof document === 'undefined') return fallback;
	const parsed = Number.parseFloat(
		getComputedStyle(document.documentElement).getPropertyValue(name)
	);
	return Number.isNaN(parsed) ? fallback : parsed;
};

export function stepIn(_node: Element, { direction = 1 }: StepParams = {}): TransitionConfig {
	const travel = prefersReducedMotion() ? 0 : cssNumber('--motion-slide', 12);
	return {
		duration: cssMs('--motion-base', 200),
		easing: cubicOut,
		css: (t: number, u: number) =>
			`opacity: ${t}; transform: translateX(${direction * travel * u}px)`
	};
}

export function stepOut(node: HTMLElement, { direction = 1 }: StepParams = {}): TransitionConfig {
	const travel = prefersReducedMotion() ? 0 : cssNumber('--motion-slide', 12);
	node.style.position = 'absolute';
	node.style.inset = '0 0 auto 0';
	node.style.pointerEvents = 'none';
	node.inert = true;
	return {
		duration: cssMs('--motion-quick', 100),
		easing: cubicIn,
		css: (t: number, u: number) =>
			`opacity: ${t}; transform: translateX(${-direction * travel * u}px)`
	};
}

const GROW_FROM_SCALE = 0.3;
const lastPress = { x: Number.NaN, y: Number.NaN };

function rememberPointer(event: PointerEvent) {
	lastPress.x = event.clientX;
	lastPress.y = event.clientY;
}

function rememberFocused(event: KeyboardEvent) {
	if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'ArrowDown') return;
	const focused = document.activeElement;
	if (!(focused instanceof HTMLElement) || focused === document.body) return;
	const rect = focused.getBoundingClientRect();
	lastPress.x = rect.left + rect.width / 2;
	lastPress.y = rect.top + rect.height / 2;
}

if (typeof window !== 'undefined') {
	window.addEventListener('pointerdown', rememberPointer, { capture: true, passive: true });
	window.addEventListener('keydown', rememberFocused, { capture: true, passive: true });
}

function originInside(node: HTMLElement): string {
	const rect = node.getBoundingClientRect();
	if (Number.isNaN(lastPress.x)) return `${rect.width}px 0px`;
	return `${lastPress.x - rect.left}px ${lastPress.y - rect.top}px`;
}

const growTransition =
	(entering: boolean) =>
	(node: HTMLElement): TransitionConfig => {
		const reduced = prefersReducedMotion();
		const origin = originInside(node);
		if (!entering) node.style.pointerEvents = 'none';
		return {
			duration: cssMs(entering ? '--motion-base' : '--motion-fast', entering ? 200 : 140),
			easing: entering ? cubicOut : cubicIn,
			css: (t: number) =>
				reduced
					? `opacity: ${t}`
					: `opacity: ${Math.min(1, t * 1.6)}; transform-origin: ${origin}; transform: scale(${GROW_FROM_SCALE + (1 - GROW_FROM_SCALE) * t})`
		};
	};

export const popIn = growTransition(true);
export const popOut = growTransition(false);

export function smoothHeight(node: HTMLElement): ActionReturn | undefined {
	const track = node.firstElementChild;
	if (!track || typeof ResizeObserver === 'undefined') return;
	let lastHeight = -1;

	const observer = new ResizeObserver(([entry]) => {
		if (!entry) return;
		const height = entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height;
		if (height === 0) return;
		if (Math.abs(height - lastHeight) < 0.5) return;
		if (lastHeight >= 0 && !prefersReducedMotion()) node.style.overflow = 'clip';
		node.style.height = `${height}px`;
		lastHeight = height;
	});

	const release = (event: TransitionEvent) => {
		if (event.target === node && event.propertyName === 'height') node.style.overflow = '';
	};

	node.addEventListener('transitionend', release);
	observer.observe(track);
	return {
		destroy() {
			observer.disconnect();
			node.removeEventListener('transitionend', release);
		}
	};
}
