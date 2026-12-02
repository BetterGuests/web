import type { OnNavigate } from '$app/navigation';
import { prefersReducedMotion } from '#lib/ui/motion.ts';
import { sheetKind, sheetSteps, type Box } from '#lib/ui/sheetNavigation.ts';

const NARROW_QUERY = '(max-width: 960px)';
const ORIGIN_FRESH_MS = 1500;
const DEFAULT_SHEET_RADIUS_PX = 20;

let latest: ViewTransition | undefined;
let lastClick: { readonly box: Box; readonly at: number } | undefined;

const browserAlreadyAnimated = (event: Event | undefined): boolean =>
	Boolean(event && 'hasUAVisualTransition' in event && event.hasUAVisualTransition);

if (typeof document !== 'undefined') {
	document.addEventListener(
		'click',
		(event) => {
			const target =
				event.target instanceof Element ? event.target.closest('a[href], button') : null;
			if (!target) return;
			const { top, right, bottom, left } = target.getBoundingClientRect();
			lastClick = { box: { top, right, bottom, left }, at: performance.now() };
		},
		{ capture: true, passive: true }
	);
}

function clickOrigin(): Box | undefined {
	if (!lastClick || performance.now() - lastClick.at > ORIGIN_FRESH_MS) return undefined;
	const { box } = lastClick;
	const onScreen =
		box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
	return onScreen ? box : undefined;
}

function sheetRadius(root: HTMLElement): number {
	const parsed = Number.parseFloat(getComputedStyle(root).getPropertyValue('--bg-radius-sheet'));
	return Number.isNaN(parsed) ? DEFAULT_SHEET_RADIUS_PX : parsed;
}

function playSheet(
	root: HTMLElement,
	kind: NonNullable<ReturnType<typeof sheetKind>>,
	origin: Box | undefined
): void {
	const view = { width: innerWidth, height: innerHeight };
	for (const { layer, keyframes, duration, easing } of sheetSteps(
		kind,
		origin,
		view,
		sheetRadius(root)
	)) {
		root.animate(keyframes, {
			duration,
			easing,
			fill: 'both',
			pseudoElement: `::view-transition-${layer}(root)`
		});
	}
}

export function pageTransition(navigation: OnNavigate): Promise<void> | undefined {
	const from = navigation.from?.url.pathname;
	const to = navigation.to?.url.pathname;
	if (!('startViewTransition' in document) || prefersReducedMotion()) return;
	if (!from || !to || from === to) return;
	if (navigation.type === 'popstate' && browserAlreadyAnimated(navigation.event)) return;

	const root = document.documentElement;
	const kind = sheetKind({
		from,
		to,
		type: navigation.type,
		narrow: matchMedia(NARROW_QUERY).matches
	});
	const origin = kind === 'grow' ? clickOrigin() : undefined;
	root.dataset.nav = '';
	if (kind) root.dataset.sheet = kind;

	return new Promise((resolve) => {
		const transition = document.startViewTransition(async () => {
			resolve();
			await navigation.complete.catch(() => undefined);
		});
		latest = transition;
		void transition.ready.then(
			() => {
				if (kind && latest === transition) playSheet(root, kind, origin);
			},
			() => undefined
		);
		void transition.finished.finally(() => {
			if (latest !== transition) return;
			delete root.dataset.nav;
			delete root.dataset.sheet;
		});
	});
}
