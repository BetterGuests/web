import { snapAway } from '#lib/messages/snap.ts';
import { glideDuration, reducedMotion } from '#lib/messages/motion.ts';
import { playSandSound } from '#lib/ui/sandSound.ts';

const REFLOW_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const MIN_SHIFT_PX = 1;

/**
 * Run `mutate` (which must finish updating the DOM) and glide every remaining child of
 * `container` from where it was to where it ended up.
 */
export async function reflow(container: HTMLElement, mutate: () => Promise<void>): Promise<void> {
	const before = new Map<Element, DOMRect>();
	for (const child of container.children) before.set(child, child.getBoundingClientRect());
	await mutate();
	if (reducedMotion()) return;
	for (const child of container.children) {
		const from = before.get(child);
		if (!from) continue;
		const to = child.getBoundingClientRect();
		const dx = from.left - to.left;
		const dy = from.top - to.top;
		if (Math.abs(dx) < MIN_SHIFT_PX && Math.abs(dy) < MIN_SHIFT_PX) continue;
		child.animate(
			[{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
			{ duration: glideDuration(Math.hypot(dx, dy)), easing: REFLOW_EASE }
		);
	}
}

/**
 * Thanos-snap the given cards, and once they have swept away remove them with `commit`
 * while the dust is still drifting, so their neighbours slide into the gap.
 */
export async function dustAway(
	cards: readonly HTMLElement[],
	container: HTMLElement,
	commit: () => Promise<void>
): Promise<void> {
	const snaps: Promise<void>[] = [];
	const swept = cards.map(
		(card, index) =>
			new Promise<void>((resolve) => {
				const snap = snapAway(card, {
					photos: true,
					ondissolve: index === 0 ? playSandSound : undefined,
					onsweep: (milliseconds) => setTimeout(resolve, milliseconds)
				});
				snaps.push(snap);
				void snap.then(resolve);
			})
	);
	await Promise.all(swept);
	await reflow(container, commit);
	await Promise.all(snaps);
}
