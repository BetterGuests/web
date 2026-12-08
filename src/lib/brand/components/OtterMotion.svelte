<script lang="ts">
	import type { OtterMotionName } from './otterPlayer.js';

	interface Props {
		motion: OtterMotionName;
		label?: string;
		size?: string;
	}

	let { motion, label = '', size = '100%' }: Props = $props();
	let canvas = $state<HTMLCanvasElement>();

	$effect(() => {
		const target = canvas;
		const chosen = motion;
		if (!target) return;
		let stop: (() => void) | undefined;
		let gone = false;
		void import('./otterPlayer.js').then(({ playOtter }) => {
			if (!gone) stop = playOtter(target, chosen);
		});
		return () => {
			gone = true;
			stop?.();
		};
	});
</script>

<canvas
	bind:this={canvas}
	style:width={size}
	role={label ? 'img' : undefined}
	aria-label={label || undefined}
	aria-hidden={label ? undefined : 'true'}
></canvas>

<style>
	canvas {
		display: block;
		max-width: 100%;
		height: auto;
		aspect-ratio: 1;
	}
</style>
