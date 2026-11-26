import { prefersReducedMotion } from '#lib/ui/motion.ts';

const SETTLE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const GLIDE_MS = 320;
const FLY_MS = 420;
const FLY_X_MS = 360;
const POP_MS = 300;
const FADE_MS = 160;
const COLLAPSE_MS = 220;
const FLASH_MS = 900;
const ANIMATION_FALLBACK_MS = 300;

export const reducedMotion = prefersReducedMotion;

export function glideUp(list: HTMLElement, distance: number): void {
	if (reducedMotion() || distance <= 0) return;
	list.animate([{ transform: `translateY(${distance}px)` }, { transform: 'translateY(0)' }], {
		duration: GLIDE_MS,
		easing: SETTLE
	});
}

export interface ComposerSnapshot {
	readonly rect: DOMRect;
	readonly color: string;
	readonly background: string;
}

export function snapshotComposer(field: HTMLElement): ComposerSnapshot {
	const style = getComputedStyle(field);
	return {
		rect: field.getBoundingClientRect(),
		color: style.color,
		background: style.backgroundColor
	};
}

export function flyFromComposer(
	row: HTMLElement,
	bubble: HTMLElement,
	from: ComposerSnapshot,
	glide: number
): void {
	if (reducedMotion()) {
		fadeIn(bubble);
		return;
	}
	const to = bubble.getBoundingClientRect();
	const dx = from.rect.left - to.left;
	const dy = from.rect.bottom - to.bottom - glide;
	const final = getComputedStyle(bubble);
	row.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], {
		duration: FLY_MS,
		easing: SETTLE
	});
	bubble.animate(
		[
			{
				translate: `${dx}px 0`,
				backgroundColor: from.background,
				color: from.color,
				boxShadow: 'none',
				borderRadius: '24px'
			},
			{
				translate: '0 0',
				backgroundColor: final.backgroundColor,
				color: final.color,
				boxShadow: final.boxShadow,
				borderRadius: final.borderRadius
			}
		],
		{ duration: FLY_X_MS, easing: 'cubic-bezier(0.3, 0, 0.1, 1)' }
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

export async function collapse(row: HTMLElement): Promise<void> {
	const height = row.getBoundingClientRect().height;
	const duration = reducedMotion() ? FADE_MS : COLLAPSE_MS;
	const animation = row.animate(
		[
			{ height: `${height}px`, marginBlock: '0px', opacity: 1 },
			{ height: '0px', marginBlock: '-3px', opacity: 0 }
		],
		{ duration, easing: SETTLE, fill: 'forwards' }
	);
	row.style.overflow = 'hidden';
	await Promise.race([
		animation.finished.catch(() => undefined),
		new Promise((done) => setTimeout(done, duration + ANIMATION_FALLBACK_MS))
	]);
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
