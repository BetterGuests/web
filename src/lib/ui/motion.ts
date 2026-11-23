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

const popTransition =
	(entering: boolean) =>
	(node: HTMLElement): TransitionConfig => {
		const reduced = prefersReducedMotion();
		const shrink = 1 - cssNumber('--motion-pop-scale', 0.96);
		const rise = cssNumber('--motion-pop-rise', 4);
		if (!entering) node.style.pointerEvents = 'none';
		return {
			duration: cssMs(entering ? '--motion-fast' : '--motion-quick', entering ? 140 : 100),
			easing: entering ? cubicOut : cubicIn,
			css: (t: number, u: number) =>
				reduced
					? `opacity: ${t}`
					: `opacity: ${t}; transform: translateY(${-rise * u}px) scale(${1 - shrink * u})`
		};
	};

export const popIn = popTransition(true);
export const popOut = popTransition(false);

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
