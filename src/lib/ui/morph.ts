import { cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';
import { prefersReducedMotion } from './motion.ts';

const OPEN_MS = 500;
const CLOSE_MS = 380;
const SPREAD_SHARE = 0.75;
const DROP_DELAY = 0.08;
const BOUNCE = 0.3;
const SPLIT_DELAY = 0.35;
const MERGE_SHARE = 0.5;
const FADE_MS = 160;
const LABEL_CLASS = 'morph-label';

interface Box {
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
	readonly left: number;
	readonly width: number;
	readonly height: number;
}

export interface MorphParams {
	readonly from: () => HTMLElement | undefined;
	readonly radius: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const jelly = (x: number) => 1 + (BOUNCE + 1) * (x - 1) ** 3 + BOUNCE * (x - 1) ** 2;

export interface Shape {
	readonly spread: number;
	readonly drop: number;
	readonly split: number;
}

export function openingShape(time: number): Shape {
	return {
		spread: jelly(clamp(time / SPREAD_SHARE)),
		drop: jelly(clamp((time - DROP_DELAY) / (1 - DROP_DELAY))),
		split: jelly(clamp((time - SPLIT_DELAY) / (1 - SPLIT_DELAY)))
	};
}

export function closingShape(time: number): Shape {
	const elapsed = 1 - time;
	const remaining = 1 - cubicOut(elapsed);
	return {
		spread: remaining,
		drop: remaining,
		split: 1 - cubicOut(clamp(elapsed / MERGE_SHARE))
	};
}

export function morphStyle(from: Box, within: Box, radius: number, shape: Shape): string {
	const gap = (distance: number, progress: number) => `${distance * (1 - progress)}px`;
	const settled = clamp(shape.drop);
	return [
		`--morph: ${settled}`,
		`--morph-split: ${shape.split}`,
		`--morph-top: ${gap(from.top - within.top, shape.drop)}`,
		`--morph-right: ${gap(within.right - from.right, shape.spread)}`,
		`--morph-bottom: ${gap(within.bottom - from.bottom, shape.drop)}`,
		`--morph-left: ${gap(from.left - within.left, shape.spread)}`,
		`--morph-radius: ${radius + (from.height / 2 - radius) * (1 - settled)}px`
	].join('; ');
}

function carryLabel(node: Element, source: HTMLElement, origin: Box, within: Box): void {
	node.querySelector(`:scope > .${LABEL_CLASS}`)?.remove();
	const label = source.cloneNode(true) as HTMLElement;
	label.classList.add(LABEL_CLASS);
	label.inert = true;
	label.setAttribute('aria-hidden', 'true');
	Object.assign(label.style, {
		position: 'absolute',
		zIndex: '1',
		boxSizing: 'border-box',
		margin: '0',
		borderColor: 'transparent',
		background: 'transparent',
		boxShadow: 'none',
		scale: 'none',
		transition: 'none',
		pointerEvents: 'none',
		visibility: 'visible',
		color: getComputedStyle(source).color,
		top: `${origin.top - within.top}px`,
		left: `${origin.left - within.left}px`,
		width: `${origin.width}px`,
		height: `${origin.height}px`
	});
	node.append(label);
}

export function morph(node: Element, { from, radius }: MorphParams): TransitionConfig {
	const source = from();
	const closing = source?.style.visibility === 'hidden';
	if (source) source.style.visibility = '';
	const origin = source?.getBoundingClientRect();
	if (prefersReducedMotion() || !source || !origin?.width) {
		return { duration: FADE_MS, css: (t) => `opacity: ${t}` };
	}
	const within = node.getBoundingClientRect();
	const fill = getComputedStyle(source).backgroundColor;
	carryLabel(node, source, origin, within);
	source.style.visibility = 'hidden';
	const shape = closing ? closingShape : openingShape;
	return {
		duration: closing ? CLOSE_MS : OPEN_MS,
		css: (t) => `${morphStyle(origin, within, radius, shape(t))}; --morph-fill: ${fill}`,
		tick: (t) => {
			source.style.visibility = t > 0 ? 'hidden' : '';
		}
	};
}
