<script>
	import { onMount } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import { appleMapPalette, distanceKm } from '#lib/map.js';

	/** @type {{lat: number, lon: number, label?: string, expandHref?: string}} */
	let { lat, lon, label = 'Approximate area on a map', expandHref } = $props();

	const START_ZOOM = 12.2;
	const FAR_KM = 8;
	const RETURN_SECONDS = 1.2;
	const HOUSE_ICON =
		'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3.2 2.8 11.1a.8.8 0 0 0 .5 1.4H5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-7.5h1.7a.8.8 0 0 0 .5-1.4z"/></svg>';
	const START_PITCH = 0.55;

	/** @type {HTMLDivElement | undefined} */
	let host = $state();
	let failed = $state(false);
	let far = $state(false);
	let flyHome = () => {};

	onMount(() => {
		if (!host) return;
		const container = host;
		let map = /** @type {any} */ (null);
		let marker = /** @type {any} */ (null);
		let disposed = false;
		const scheme = window.matchMedia('(prefers-color-scheme: dark)');
		const repaint = () => {
			map?.setPalette(appleMapPalette());
		};

		import('@coet/map')
			.then((lib) => {
				if (disposed) return;
				map = new lib.COETMap(container, {
					camera: { lat, lon, zoom: START_ZOOM, bearing: 0, pitch: START_PITCH },
					palette: appleMapPalette(),
					globe: false,
					terrain: false,
					hillshade: false,
					zoomRange: [9, 17]
				});
				const pin = document.createElement('span');
				pin.className = 'stay-home';
				pin.innerHTML = HOUSE_ICON;
				marker = map.addMarker({ lat, lon, element: pin, anchor: 'center' });
				flyHome = () =>
					map.fly({ lat, lon, zoom: START_ZOOM, pitch: START_PITCH }, { duration: RETURN_SECONDS });
				map.map.on('moveend', () => {
					const c = map.currentCameraPosition();
					far = distanceKm({ lat, lon }, c) > FAR_KM;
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
