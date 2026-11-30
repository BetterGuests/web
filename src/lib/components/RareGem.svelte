<script lang="ts">
	import gem from '#lib/assets/gem/rare-find.webp';
	import { CANVAS_REACH, startGem } from '#lib/gem/gemRenderer.ts';

	let { size = 30 }: { size?: number } = $props();

	let drawn = $state(false);

	function animate(canvas: HTMLCanvasElement) {
		return startGem(canvas, gem, (shown) => (drawn = shown));
	}
</script>

<span class="gem" style:width="{size}px" style:--reach={CANVAS_REACH} aria-hidden="true">
	<img class:hidden={drawn} src={gem} alt="" width="320" height="267" />
	<canvas {@attach animate}></canvas>
</span>

<style>
	.gem {
		position: relative;
		display: inline-block;
		flex: none;
	}
	img {
		display: block;
		width: 100%;
		height: auto;
	}
	.hidden {
		visibility: hidden;
	}
	canvas {
		position: absolute;
		top: 50%;
		left: 50%;
		width: calc(var(--reach) * 100%);
		height: calc(var(--reach) * 100%);
		pointer-events: none;
		translate: -50% -50%;
	}
</style>
