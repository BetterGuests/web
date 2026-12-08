<script lang="ts">
	import type { Snippet } from 'svelte';
	import { createPull, peekHead, peekPaws, sealSpinner, useCanvas } from './otterPeek.js';

	const WIDTH = 280;
	const REVEAL = 200;
	const SPINNER = { x: 112, y: 38 };

	interface Props {
		onrefresh: () => unknown;
		children: Snippet;
		disabled?: boolean;
		size?: number;
	}

	let { onrefresh, children, disabled = false, size = 128 }: Props = $props();

	let offset = $state(0);
	let status = $state('');

	function pullable(canvas: HTMLCanvasElement, root: HTMLElement) {
		const context = canvas.getContext('2d');
		if (!context) return;
		const pull = createPull({ refresh: () => onrefresh() });
		const still = matchMedia('(prefers-reduced-motion: reduce)');
		let frame = 0;
		let origin: { x: number; y: number } | null = null;

		const scale = () => canvas.clientWidth / WIDTH;

		const paint = () => {
			const state = pull.frame();
			context.setTransform(1, 0, 0, 1, 0, 0);
			context.clearRect(0, 0, canvas.width, canvas.height);
			status = pull.stage === 'loading' ? 'Refreshing' : '';
			if (!state) {
				offset = 0;
				frame = 0;
				return;
			}
			const edge = REVEAL * state.pull;
			const shown = still.matches ? { ...state, clock: 0 } : state;
			offset = edge * scale();
			const k = canvas.width / WIDTH;
			context.setTransform(k, 0, 0, k, (WIDTH / 2) * k, 0);
			context.lineCap = context.lineJoin = 'round';
			useCanvas(context);
			context.save();
			context.beginPath();
			context.rect(-WIDTH / 2, 0, WIDTH, edge);
			context.clip();
			peekHead(edge, shown);
			sealSpinner(SPINNER.x, SPINNER.y, shown.spin, shown.clock);
			context.restore();
			peekPaws(edge, state.pull);
			frame = requestAnimationFrame(paint);
		};

		const blocked = (target: EventTarget | null) => {
			if (!(target instanceof Element) || target.closest('dialog, [aria-modal="true"]'))
				return true;
			for (let node: Element | null = target; node; node = node.parentElement)
				if (node.scrollTop > 0) return true;
			return false;
		};

		const start = (event: TouchEvent) => {
			const touch = event.touches[0];
			const usable = event.touches.length === 1 && !disabled && !blocked(event.target);
			origin = usable && touch ? { x: touch.clientX, y: touch.clientY } : null;
		};

		const move = (event: TouchEvent) => {
			const touch = event.touches[0];
			if (!origin || !touch) return;
			const across = touch.clientX - origin.x;
			const down = touch.clientY - origin.y;
			if (pull.stage !== 'drag') {
				if (Math.abs(across) > Math.abs(down) || down < 0) origin = null;
				if (!origin || down === 0) return;
			}
			if (event.cancelable) event.preventDefault();
			pull.drag(down / (REVEAL * scale()));
			if (!frame) frame = requestAnimationFrame(paint);
		};

		const end = () => {
			origin = null;
			pull.release();
		};

		const resize = new ResizeObserver(() => {
			const density = window.devicePixelRatio || 1;
			canvas.width = canvas.clientWidth * density;
			canvas.height = canvas.clientHeight * density;
		});
		resize.observe(canvas);

		root.addEventListener('touchstart', start, { passive: true });
		root.addEventListener('touchmove', move, { passive: false });
		root.addEventListener('touchend', end);
		root.addEventListener('touchcancel', end);

		return () => {
			cancelAnimationFrame(frame);
			resize.disconnect();
			root.removeEventListener('touchstart', start);
			root.removeEventListener('touchmove', move);
			root.removeEventListener('touchend', end);
			root.removeEventListener('touchcancel', end);
		};
	}

	function mountPull(root: HTMLElement) {
		const canvas = root.querySelector<HTMLCanvasElement>(':scope > canvas');
		return canvas ? pullable(canvas, root) : undefined;
	}
</script>

<div class="otter-pull" class:pulling={offset} {@attach mountPull}>
	<div class="reveal" style:height="{offset}px"></div>
	<div class="content" style:transform={offset ? `translateY(${offset}px)` : undefined}>
		{@render children()}
	</div>
	<canvas style:width="{size}px" aria-hidden="true"></canvas>
	<span class="status" role="status">{status}</span>
</div>

<style>
	.otter-pull,
	.content {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: inherit;
		align-self: stretch;
		min-width: 0;
		min-height: 0;
	}
	.otter-pull {
		flex: var(--otter-pull-grow, 0) 1 auto;
	}
	.content {
		flex: 1 1 auto;
	}
	.pulling {
		overflow: clip;
	}
	.reveal {
		position: absolute;
		inset: 0 0 auto;
		background: color-mix(in srgb, var(--bg-orange, #ff8026) 16%, var(--bg-ground));
	}
	.pulling .content {
		background: var(--bg-ground);
	}
	canvas {
		position: absolute;
		z-index: 1;
		top: 0;
		left: 50%;
		aspect-ratio: 280 / 270;
		transform: translateX(-50%);
		pointer-events: none;
	}
	.status {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
</style>
