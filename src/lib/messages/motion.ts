import { prefersReducedMotion } from '#lib/ui/motion.ts';

const SETTLE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const GLIDE_MIN_MS = 320;
const GLIDE_MAX_MS = 560;
const GLIDE_MS_PER_PX = 0.8;
const FLIGHT_MS = 480;
const FLIGHT_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const POP_MS = 300;
const FADE_MS = 160;
const COLLAPSE_MS = 220;
const COLLAPSE_MAX_MS = 960;
const COLLAPSE_MS_PER_PX = 2.2;
const CLOSE_GAP_EASE = 'cubic-bezier(0.37, 0, 0.23, 1)';
const GAP_CANCEL_PX = -3;
const REMOVAL_NOTE_PX = 19;
const REMOVAL_NOTE_MARGIN_PX = 2;
const FLASH_MS = 900;
const ANIMATION_FALLBACK_MS = 300;

export const reducedMotion = prefersReducedMotion;

export function glideDuration(distance: number): number {
	return Math.min(GLIDE_MAX_MS, GLIDE_MIN_MS + distance * GLIDE_MS_PER_PX);
}

export function closingDuration(height: number, atLeast: number): number {
	const forHeight = Math.min(COLLAPSE_MAX_MS, COLLAPSE_MS + height * COLLAPSE_MS_PER_PX);
	return Math.max(atLeast, forHeight);
}

export function glideUp(list: HTMLElement, distance: number): void {
	if (reducedMotion() || distance <= 0) return;
	list.animate([{ transform: `translateY(${distance}px)` }, { transform: 'translateY(0)' }], {
		duration: glideDuration(distance),
		easing: SETTLE
	});
}

export interface ComposerSnapshot {
	readonly rect: DOMRect;
	readonly textLeft: number;
	readonly textTop: number;
	readonly fontSize: number;
	readonly color: string;
	readonly background: string;
}

function textOrigin(node: HTMLElement, rect: DOMRect): { left: number; top: number } {
	const style = getComputedStyle(node);
	return {
		left: rect.left + parseFloat(style.paddingLeft),
		top: rect.top + parseFloat(style.paddingTop)
	};
}

export function snapshotComposer(field: HTMLElement): ComposerSnapshot {
	const style = getComputedStyle(field);
	const rect = field.getBoundingClientRect();
	const origin = textOrigin(field, rect);
	return {
		rect,
		textLeft: origin.left,
		textTop: origin.top,
		fontSize: parseFloat(style.fontSize),
		color: style.color,
		background: style.backgroundColor
	};
}

export function flyFromComposer(bubble: HTMLElement, from: ComposerSnapshot, glide: number): void {
	if (reducedMotion()) {
		fadeIn(bubble);
		return;
	}
	const to = bubble.getBoundingClientRect();
	const landing = textOrigin(bubble, to);
	const text = bubble.querySelector('p');
	const finalFontSize = text ? parseFloat(getComputedStyle(text).fontSize) : from.fontSize;
	const startScale = from.fontSize / finalFontSize;
	const dx = from.textLeft - landing.left;
	const dy = from.textTop - landing.top - glide;
	const final = getComputedStyle(bubble);
	bubble.style.transformOrigin = 'top left';
	bubble.animate(
		[
			{
				translate: `${dx}px ${dy}px`,
				scale: `${startScale}`,
				backgroundColor: from.background,
				color: from.color,
				boxShadow: 'none',
				borderRadius: '24px'
			},
			{
				translate: '0 0',
				scale: '1',
				backgroundColor: final.backgroundColor,
				color: final.color,
				boxShadow: final.boxShadow,
				borderRadius: final.borderRadius
			}
		],
		{ duration: FLIGHT_MS, easing: FLIGHT_EASE }
	);
}

export function popIn(bubble: HTMLElement, side: 'start' | 'end'): void {
	if (reducedMotion()) {
		fadeIn(bubble);
		return;
	}
	bubble.style.transformOrigin = side === 'start' ? 'bottom left' : 'bottom right';
	bubble.animate(
		[
			{ opacity: 0, transform: 'translateY(10px) scale(0.86)' },
			{ opacity: 1, transform: 'translateY(0) scale(1)' }
		],
		{ duration: POP_MS, easing: SETTLE }
	);
}

export function fadeIn(node: HTMLElement): void {
	node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: 'ease-out' });
}

export interface CollapseOptions {
	readonly duration?: number;
	readonly leavesNote?: boolean;
	readonly fades?: boolean;
}

export async function collapse(row: HTMLElement, options: CollapseOptions = {}): Promise<void> {
	const height = row.getBoundingClientRect().height;
	const duration = reducedMotion()
		? FADE_MS
		: closingDuration(height, options.duration ?? COLLAPSE_MS);
	const { marginTop, marginBottom } = getComputedStyle(row);
	const start = { height: `${height}px`, marginBlock: `${marginTop} ${marginBottom}`, opacity: 1 };
	const end = options.leavesNote
		? { height: `${REMOVAL_NOTE_PX}px`, marginBlock: `${REMOVAL_NOTE_MARGIN_PX}px`, opacity: 1 }
		: { height: '0px', marginBlock: `${GAP_CANCEL_PX}px`, opacity: options.fades ? 0 : 1 };
	row.style.alignItems = 'flex-start';
	if (options.fades) row.style.overflow = 'hidden';
	const animation = row.animate([start, end], {
		duration,
		easing: CLOSE_GAP_EASE,
		fill: 'forwards'
	});
	await Promise.race([
		animation.finished.catch(() => undefined),
		new Promise((done) => setTimeout(done, duration + ANIMATION_FALLBACK_MS))
	]);
}

export function resizeFrom(node: HTMLElement, before: DOMRect, duration = COLLAPSE_MS): void {
	if (reducedMotion()) return;
	const after = node.getBoundingClientRect();
	node.animate(
		[
			{ width: `${before.width}px`, height: `${before.height}px` },
			{ width: `${after.width}px`, height: `${after.height}px` }
		],
		{ duration, easing: CLOSE_GAP_EASE }
	);
}

export function flash(node: HTMLElement): void {
	node.animate(
		[
			{ boxShadow: '0 0 0 0 transparent' },
			{ boxShadow: '0 0 0 4px var(--bg-sand)', offset: 0.25 },
			{ boxShadow: '0 0 0 0 transparent' }
		],
		{ duration: reducedMotion() ? FADE_MS : FLASH_MS, easing: 'ease-out' }
	);
}

const BURST_COUNT = 6;
const BURST_JITTER_DEG = 18;
const BURST_MIN_PX = 18;
const BURST_MAX_PX = 34;
const BURST_MS = 520;
const BURST_CLEANUP_BUFFER_MS = 200;

function between(min: number, max: number): number {
	return min + Math.random() * (max - min);
}

export function burst(anchor: HTMLElement, glyph: string): void {
	if (reducedMotion()) return;
	const rect = anchor.getBoundingClientRect();
	const layer = document.createElement('div');
	layer.setAttribute('aria-hidden', 'true');
	Object.assign(layer.style, {
		position: 'fixed',
		left: `${rect.left + rect.width / 2}px`,
		top: `${rect.top + rect.height / 2}px`,
		pointerEvents: 'none',
		userSelect: 'none',
		zIndex: '60'
	});
	for (let index = 0; index < BURST_COUNT; index += 1) {
		const angle =
			((360 / BURST_COUNT) * index - 90 + between(-BURST_JITTER_DEG, BURST_JITTER_DEG)) *
			(Math.PI / 180);
		const distance = between(BURST_MIN_PX, BURST_MAX_PX) * (index % 2 === 0 ? 1 : 0.75);
		const piece = document.createElement('span');
		piece.textContent = glyph;
		Object.assign(piece.style, {
			position: 'absolute',
			left: '0',
			top: '0',
			fontSize: index % 2 === 0 ? '13px' : '10px',
			lineHeight: '1',
			translate: '-50% -50%'
		});
		layer.append(piece);
		piece.animate(
			[
				{ transform: 'translate(0, 0) scale(0.4)', opacity: 1 },
				{
					transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px) scale(1) rotate(${between(-30, 30)}deg)`,
					opacity: 0
				}
			],
			{ duration: BURST_MS, easing: SETTLE, fill: 'forwards' }
		);
	}
	document.body.append(layer);
	setTimeout(() => {
		layer.remove();
	}, BURST_MS + BURST_CLEANUP_BUFFER_MS);
}

const CLEAR_MS = 160;

export async function clearAway(node: HTMLElement): Promise<void> {
	const duration = reducedMotion() ? FADE_MS : CLEAR_MS;
	const animation = node.animate(
		[
			{ opacity: 1, transform: 'scale(1)' },
			{ opacity: 0, transform: 'scale(0.6)' }
		],
		{ duration, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
	);
	await Promise.race([
		animation.finished.catch(() => undefined),
		new Promise((done) => setTimeout(done, duration + ANIMATION_FALLBACK_MS))
	]);
}
