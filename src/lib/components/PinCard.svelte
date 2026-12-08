<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cubicIn, cubicOut } from 'svelte/easing';
	import type { TransitionConfig } from 'svelte/transition';
	import { motionMs } from '#lib/ui/motion.ts';
	import { releaseVelocity, resistedTop, type DragSample } from '#lib/ui/sheetRelease.ts';

	interface Props {
		label: string;
		height?: number;
		onclose: () => void;
		children: Snippet;
	}

	const DRAG_START_DISTANCE = 6;
	const DISMISS_DISTANCE = 72;
	const DISMISS_VELOCITY = 0.5;
	const PULL_UP_LIMIT = 36;
	const ENTER_MS = 300;
	const EXIT_MS = 200;
	const OFFSCREEN_GAP = 48;

	let { label, height = $bindable(0), onclose, children }: Props = $props();

	let dragY = $state(0);
	let dragging = $state(false);
	let pressed = false;
	let startX = 0;
	let startY = 0;
	let samples: DragSample[] = [];
	let swallowClick = false;

	// Slides up from below the screen, and leaves from wherever a swipe dropped it.
	function slide(entering: boolean) {
		return (node: HTMLElement): TransitionConfig => {
			const travel = node.offsetHeight + OFFSCREEN_GAP;
			const from = entering ? travel : dragY;
			const to = entering ? 0 : travel;
			return {
				duration: motionMs(entering ? ENTER_MS : EXIT_MS),
				easing: entering ? cubicOut : cubicIn,
				css: (t: number, u: number) =>
					`translate: 0 ${from + (to - from) * (entering ? 1 - t : u)}px; opacity: ${Math.min(1, t * 2.5)}`
			};
		};
	}

	const enter = slide(true);
	const leave = slide(false);

	function onPointerDown(event: PointerEvent) {
		if (!event.isPrimary || event.button !== 0) return;
		pressed = true;
		startX = event.clientX;
		startY = event.clientY;
		samples = [{ y: event.clientY, time: event.timeStamp }];
	}

	function onPointerMove(event: PointerEvent) {
		if (!pressed) return;
		const deltaY = event.clientY - startY;
		if (!dragging) {
			const deltaX = event.clientX - startX;
			if (Math.abs(deltaY) < DRAG_START_DISTANCE || Math.abs(deltaY) < Math.abs(deltaX)) return;
			dragging = true;
			(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		}
		samples = [...samples.slice(-7), { y: event.clientY, time: event.timeStamp }];
		// Pulling down follows the finger; pulling up stretches and pulls back.
		dragY = deltaY >= 0 ? deltaY : -resistedTop(-deltaY, 0, 0, PULL_UP_LIMIT);
	}

	function onPointerUp(event: PointerEvent) {
		if (!pressed) return;
		pressed = false;
		if (!dragging) return;
		dragging = false;
		swallowClick = true;
		const velocity = releaseVelocity(samples, event.timeStamp);
		if (dragY > DISMISS_DISTANCE || velocity > DISMISS_VELOCITY) onclose();
		else dragY = 0;
	}

	function onClickCapture(event: MouseEvent) {
		if (!swallowClick) return;
		swallowClick = false;
		event.preventDefault();
		event.stopPropagation();
	}
</script>

<div
	class="pin-card"
	class:dragging
	role="group"
	aria-label={label}
	style:--drag="{dragY}px"
	bind:clientHeight={height}
	in:enter
	out:leave
	onpointerdown={onPointerDown}
	onpointermove={onPointerMove}
	onpointerup={onPointerUp}
	onpointercancel={onPointerUp}
	onclickcapture={onClickCapture}
>
	<span class="grab" aria-hidden="true"></span>
	{@render children()}
</div>

<style>
	.pin-card {
		position: fixed;
		right: 12px;
		bottom: calc(12px + env(safe-area-inset-bottom));
		left: 12px;
		z-index: 6;
		box-sizing: border-box;
		max-width: 520px;
		margin-inline: auto;
		padding: 18px 8px 8px;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		translate: 0 var(--drag);
		touch-action: pan-x;
		transition: translate 240ms var(--ease-out);
	}
	.pin-card.dragging {
		transition: none;
		will-change: translate;
	}
	.grab {
		position: absolute;
		top: 7px;
		left: 50%;
		width: 36px;
		height: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-hairline);
		translate: -50% 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.pin-card {
			transition: none;
		}
	}
</style>
