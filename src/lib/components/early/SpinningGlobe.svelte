<script lang="ts">
	import type { COETMap } from '@coet/map';
	import BaseMap from '#lib/components/BaseMap.svelte';
	import { zoomForVisibleGlobeRadius } from '#lib/stays/globeGlow.ts';
	import { spinGlobe, type GlobeSpin } from '#lib/stays/globeSpin.ts';

	const US_VIEW = { lat: 30, lon: -96 };
	const GLOBE_FILL = 0.84;
	const PRELOAD_MARGIN = '240px';

	let frame = $state<HTMLDivElement>();
	let size = $state<{ width: number; height: number }>();
	let near = $state(false);
	let spin: GlobeSpin | undefined;

	$effect(() => {
		if (!frame) return;
		const target = frame;
		const watcher = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				size = { width: target.clientWidth, height: target.clientHeight };
				near = true;
				watcher.disconnect();
			},
			{ rootMargin: PRELOAD_MARGIN }
		);
		watcher.observe(target);
		return () => {
			watcher.disconnect();
			spin?.stop();
		};
	});

	function zoomToFit(box: { width: number; height: number }) {
		const radius = (Math.min(box.width, box.height) / 2) * GLOBE_FILL;
		return zoomForVisibleGlobeRadius(radius, US_VIEW.lat, box.height);
	}

	function start(created: COETMap) {
		const { map } = created;
		for (const handler of [
			map.scrollZoom,
			map.boxZoom,
			map.dragRotate,
			map.dragPan,
			map.keyboard,
			map.doubleClickZoom,
			map.touchZoomRotate,
			map.touchPitch
		]) {
			handler.disable();
		}
		spin = spinGlobe(map);
	}
</script>

<div bind:this={frame} class="globe">
	{#if near && size}
		<BaseMap
			camera={{ ...US_VIEW, zoom: zoomToFit(size) }}
			zoomRange={[Math.min(0, zoomToFit(size)), 6]}
			label="A spinning globe starting over the United States"
			onready={start}
		/>
	{/if}
</div>

<style>
	.globe {
		position: relative;
		width: 100%;
		height: 100%;
		min-height: 320px;
	}
	.globe :global(canvas) {
		touch-action: pan-y;
		cursor: default;
	}
</style>
