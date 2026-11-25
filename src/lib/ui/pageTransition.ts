import type { OnNavigate } from '$app/navigation';
import { prefersReducedMotion } from '#lib/ui/motion.ts';
import { pageDirection } from '#lib/ui/pageDirection.ts';

let latest: ViewTransition | undefined;

const browserAlreadyAnimated = (event: Event | undefined): boolean =>
	Boolean(event && 'hasUAVisualTransition' in event && event.hasUAVisualTransition);

export function pageTransition(navigation: OnNavigate): Promise<void> | undefined {
	const from = navigation.from?.url.pathname;
	const to = navigation.to?.url.pathname;
	if (!('startViewTransition' in document) || prefersReducedMotion()) return;
	if (!from || !to || from === to) return;
	if (navigation.type === 'popstate' && browserAlreadyAnimated(navigation.event)) return;

	const delta = navigation.type === 'popstate' ? navigation.delta : undefined;
	const root = document.documentElement;
	root.dataset.nav = pageDirection({ from, to, delta });

	return new Promise((resolve) => {
		const transition = document.startViewTransition(async () => {
			resolve();
			await navigation.complete.catch(() => undefined);
		});
		latest = transition;
		transition.ready.catch(() => undefined);
		void transition.finished.finally(() => {
			if (latest === transition) delete root.dataset.nav;
		});
	});
}
