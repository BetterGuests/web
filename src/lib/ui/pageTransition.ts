import type { OnNavigate } from '$app/navigation';
import { prefersReducedMotion } from '#lib/ui/motion.ts';
import {
	fadeSteps,
	sheetKind,
	sheetSteps,
	type SheetKind,
	type SheetStep
} from '#lib/ui/sheetNavigation.ts';

const NARROW_QUERY = '(max-width: 960px)';
const DEFAULT_SHEET_RADIUS_PX = 20;

let latest: ViewTransition | undefined;

const browserAlreadyAnimated = (event: Event | undefined): boolean =>
	Boolean(event && 'hasUAVisualTransition' in event && event.hasUAVisualTransition);

function sheetRadius(root: HTMLElement): number {
	const parsed = Number.parseFloat(getComputedStyle(root).getPropertyValue('--bg-radius-sheet'));
	return Number.isNaN(parsed) ? DEFAULT_SHEET_RADIUS_PX : parsed;
}

function stepsFor(root: HTMLElement, kind: SheetKind): SheetStep[] {
	return prefersReducedMotion() ? fadeSteps(kind) : sheetSteps(kind, sheetRadius(root));
}

function playSheet(root: HTMLElement, steps: readonly SheetStep[]): void {
	for (const { layer, keyframes, duration, easing } of steps) {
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
	if (!('startViewTransition' in document)) return;
	if (!from || !to || from === to) return;
	if (navigation.type === 'popstate' && browserAlreadyAnimated(navigation.event)) return;

	const root = document.documentElement;
	const kind = sheetKind({
		from,
		to,
		type: navigation.type,
		narrow: matchMedia(NARROW_QUERY).matches
	});
	if (!kind && prefersReducedMotion()) return;
	const steps = kind ? stepsFor(root, kind) : [];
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
				if (latest === transition) playSheet(root, steps);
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
