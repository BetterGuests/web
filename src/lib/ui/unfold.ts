import { cubicIn, cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';
import { prefersReducedMotion } from './motion.ts';

const OPEN_MS = 460;
const CLOSE_MS = 280;
const FADE_MS = 160;
const SURFACE_FADE_RATE = 4;

export interface Box {
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
	readonly left: number;
	readonly width: number;
	readonly height: number;
}

export interface UnfoldParams {
	readonly from: () => Box | undefined;
}

export function unfoldClip(from: Box, within: Box, progress: number): string {
	const closed = 1 - progress;
	const inset = (gap: number) => `${Math.max(gap, 0) * closed}px`;
	const sides = [
		inset(from.top - within.top),
		inset(within.right - from.right),
		inset(within.bottom - from.bottom),
		inset(from.left - within.left)
	].join(' ');
	return `inset(${sides} round ${(from.height / 2) * closed}px)`;
}

const unfold =
	(opening: boolean) =>
	(node: HTMLElement, { from }: UnfoldParams): TransitionConfig => {
		if (!opening) node.style.pointerEvents = 'none';
		const origin = from();
		if (prefersReducedMotion() || !origin?.width) {
			return { duration: FADE_MS, css: (t) => `opacity: ${t}` };
		}
		const within = node.getBoundingClientRect();
		return {
			duration: opening ? OPEN_MS : CLOSE_MS,
			easing: opening ? cubicOut : cubicIn,
			css: (t) =>
				[
					`clip-path: ${unfoldClip(origin, within, t)}`,
					`opacity: ${Math.min(1, t * SURFACE_FADE_RATE)}`,
					`--unfold: ${cubicOut(t)}`
				].join('; ')
		};
	};

export const unfoldIn = unfold(true);
export const unfoldOut = unfold(false);
