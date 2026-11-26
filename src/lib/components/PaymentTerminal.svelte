<script lang="ts">
	import { onMount } from 'svelte';
	import {
		preloadPaymentTerminal,
		terminalWithSlot,
		type Rgb
	} from '#lib/checkout/terminalArtwork.ts';
	import {
		TERMINAL_FRAME_MS,
		createTerminalTimeline,
		type TerminalOutcome
	} from '#lib/checkout/terminalTimeline.ts';

	interface Props {
		outcome: TerminalOutcome;
		waiting?: boolean;
		slot?: Rgb | null;
	}

	let { outcome, waiting = false, slot }: Props = $props();

	const CANVAS_SIZE = 512;
	const SCREEN = { x: 236, y: 158, width: 80, height: 64 };

	let canvas = $state<HTMLCanvasElement>();
	let reducedMotion = $state(false);

	onMount(() => {
		reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reducedMotion) return;

		let frameRequest = 0;
		let stopped = false;

		void preloadPaymentTerminal().then(({ terminal, screens }) => {
			const context = canvas?.getContext('2d');
			if (stopped || !context) return;
			const timeline = createTerminalTimeline();
			let repaintedKey = '';
			let repainted: CanvasImageSource = terminal;
			const baseFor = (tint: Rgb | null | undefined): CanvasImageSource => {
				if (tint === undefined) return terminal;
				const key = tint ? tint.join(',') : 'empty';
				if (key !== repaintedKey) {
					repainted = terminalWithSlot(terminal, tint);
					repaintedKey = key;
				}
				return repainted;
			};
			let lastFrameAt = performance.now() - TERMINAL_FRAME_MS;

			const draw = (now: number) => {
				if (stopped) return;
				if (now - lastFrameAt < TERMINAL_FRAME_MS) {
					frameRequest = requestAnimationFrame(draw);
					return;
				}
				lastFrameAt = now;
				const frame = timeline.next(outcome, waiting);
				context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
				context.globalAlpha = 1;
				context.drawImage(baseFor(slot), 0, 0);
				if (frame.screen !== null) {
					context.globalAlpha = frame.opacity;
					context.drawImage(
						screens,
						0,
						frame.screen * SCREEN.height,
						SCREEN.width,
						SCREEN.height,
						SCREEN.x,
						SCREEN.y,
						SCREEN.width,
						SCREEN.height
					);
				}
				if (!frame.settled) frameRequest = requestAnimationFrame(draw);
			};
			frameRequest = requestAnimationFrame(draw);
		});

		return () => {
			stopped = true;
			cancelAnimationFrame(frameRequest);
		};
	});
</script>

{#if reducedMotion}
	<img class="terminal" src="/payment/{outcome}-still.png" alt="" width="144" height="144" />
{:else}
	<canvas
		bind:this={canvas}
		class="terminal"
		width={CANVAS_SIZE}
		height={CANVAS_SIZE}
		aria-hidden="true"
	></canvas>
{/if}

<style>
	.terminal {
		position: relative;
		z-index: 2;
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
