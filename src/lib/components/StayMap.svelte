<script lang="ts">
	import { onMount } from 'svelte';
	import type { COETMap } from '@coet/map';
	import type { ResolvedPathname } from '$app/types';
	import Icon from '#lib/components/Icon.svelte';
	import { appleMapPalette } from '#lib/stays/mapPalette.ts';
	import { distanceKm } from '#lib/stays/geo.ts';

	interface Props {
		lat: number;
		lon: number;
		label?: string;
		expandHref?: ResolvedPathname;
	}

	let { lat, lon, label = 'Approximate area on a map', expandHref }: Props = $props();

	const START_ZOOM = 12.2;
	const FAR_KM = 8;
	const RETURN_SECONDS = 1.2;
	const HOUSE_ICON =
		'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3.2 2.8 11.1a.8.8 0 0 0 .5 1.4H5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-7.5h1.7a.8.8 0 0 0 .5-1.4z"/></svg>';
	const START_PITCH = 0.55;
	const MAP_FEATURES = { globe: false, terrain: false, hillshade: false };

	let host = $state<HTMLDivElement>();
	let failed = $state(false);
	let far = $state(false);
	let flyHome = $state<() => void>();

	onMount(() => {
		if (!host) return;
		const container = host;
		let map: COETMap | undefined;
		let marker: ReturnType<COETMap['addMarker']> | undefined;
		let disposed = false;
		const scheme = window.matchMedia('(prefers-color-scheme: dark)');
		const repaint = () => {
			map?.setPalette(appleMapPalette());
		};
		const flyTo = () => {
			map?.fly({ lat, lon, zoom: START_ZOOM, pitch: START_PITCH }, { duration: RETURN_SECONDS });
		};

		import('@coet/map')
			.then((lib) => {
				if (disposed) return;
				const created = new lib.COETMap(container, {
					...MAP_FEATURES,
					camera: { lat, lon, zoom: START_ZOOM, bearing: 0, pitch: START_PITCH },
					palette: appleMapPalette(),
					zoomRange: [9, 17]
				});
				const pin = document.createElement('span');
				pin.className = 'stay-home';
				pin.innerHTML = HOUSE_ICON;
				marker = created.addMarker({ lat, lon, element: pin, anchor: 'center' });
				map = created;
				flyHome = flyTo;
				created.map.on('moveend', () => {
					far = distanceKm({ lat, lon }, created.currentCameraPosition()) > FAR_KM;
				});
				scheme.addEventListener('change', repaint);
			})
			.catch(() => {
				failed = true;
			});

		return () => {
			disposed = true;
			scheme.removeEventListener('change', repaint);
			marker?.remove();
			map?.destroy();
		};
	});
</script>

<div class="map" role="img" aria-label={label}>
	<div class="canvas" bind:this={host}></div>
	{#if expandHref}
		<a class="expand" href={expandHref}>
			<Icon name="area" size={16} />
			Expand map
		</a>
	{/if}
	{#if far}
		<div class="toast" role="status">
			<span>You’ve moved away from the home.</span>
			<button type="button" onclick={flyHome}>Return to the home</button>
		</div>
	{/if}
	{#if failed}
		<p class="fallback">The map could not load.</p>
	{/if}
</div>

<style>
	.map {
		position: relative;
		height: 360px;
		overflow: hidden;
		border-radius: var(--bg-radius-card);
		background: var(--bg-sunken);
		isolation: isolate;
	}
	.canvas {
		position: absolute;
		inset: 0;
	}
	.fallback {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		margin: 0;
		color: var(--bg-ink-3);
		font-size: 14px;
	}
	.map :global(.stay-home) {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		box-shadow: var(--bg-shadow-raised);
		pointer-events: none;
	}
	.map :global(.stay-home svg) {
		fill: var(--bg-on-primary);
	}
	.expand {
		position: absolute;
		top: 16px;
		right: 16px;
		z-index: 1;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 36px;
		padding: 0 16px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink);
		font-size: 14px;
		font-weight: 500;
		text-decoration: none;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.expand:hover {
		background: var(--bg-sunken);
	}
	.expand:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.toast {
		position: absolute;
		left: 50%;
		bottom: 16px;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 12px;
		max-width: calc(100% - 32px);
		padding: 8px 8px 8px 16px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-glass);
		box-shadow: var(--bg-shadow-floating);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
		color: var(--bg-ink);
		font-size: 14px;
		font-weight: 500;
		transform: translateX(-50%);
	}
	.toast button {
		flex-shrink: 0;
		height: 36px;
		padding: 0 16px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		color: var(--bg-on-primary);
		font: inherit;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.toast button:hover {
		background: var(--bg-primary-hover);
	}
	.toast button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
</style>
