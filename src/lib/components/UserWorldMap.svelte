<script lang="ts">
	import { onMount } from 'svelte';
	import type { COETMap } from '@coet/map';
	import type { CountryCluster } from '#lib/admin/userMap.ts';
	import { appleMapPalette } from '#lib/stays/mapPalette.ts';
	import Icon from '#lib/components/Icon.svelte';

	interface Props {
		clusters: readonly CountryCluster[];
		selected: string | null;
		live?: ReadonlySet<string>;
		onselect: (code: string | null) => void;
	}

	let { clusters, selected, live = new Set(), onselect }: Props = $props();

	const START = { lat: 28, lon: -30 };
	const TILE_WIDTH = 512;
	const GLOBE_FILL = 0.82;
	const MAX_ZOOM = 8;
	const MAP_FEATURES = { globe: true, terrain: false, hillshade: false, buildings: false };
	const SMALLEST_BUBBLE = 28;
	const BUBBLE_GROWTH = 12;
	const LABELLED_COUNTRIES = 5;
	const SPIN_DEGREES_PER_SECOND = 4;

	let host = $state<HTMLDivElement>();
	let map = $state.raw<COETMap>();
	let failed = $state(false);
	let spinning = $state(false);

	function globeZoom(width: number, height: number): number {
		const diameter = Math.min(width, height) * GLOBE_FILL;
		return Math.log2((diameter * Math.PI) / TILE_WIDTH);
	}

	function bubbleSize(count: number): number {
		return Math.round(SMALLEST_BUBBLE + BUBBLE_GROWTH * Math.log2(count));
	}

	function markerFor(cluster: CountryCluster, labelled: boolean): HTMLElement {
		const people = cluster.members.length === 1 ? 'member' : 'members';
		const marker = document.createElement('div');
		marker.className = 'user-marker';

		const bubble = document.createElement('button');
		bubble.type = 'button';
		bubble.className = 'user-bubble';
		bubble.classList.toggle('on', selected === cluster.code);
		bubble.classList.toggle('live', live.has(cluster.code));
		bubble.textContent = String(cluster.members.length);
		bubble.setAttribute('aria-pressed', String(selected === cluster.code));
		bubble.setAttribute('aria-label', `${cluster.name}: ${cluster.members.length} ${people}`);
		bubble.title = cluster.cities.length
			? `${cluster.name} · ${cluster.cities.join(', ')}`
			: cluster.name;
		const size = `${bubbleSize(cluster.members.length)}px`;
		bubble.style.width = size;
		bubble.style.height = size;
		bubble.addEventListener('click', (event) => {
			event.stopPropagation();
			onselect(selected === cluster.code ? null : cluster.code);
		});
		marker.append(bubble);

		if (labelled) {
			const label = document.createElement('span');
			label.className = 'user-label';
			const place = document.createElement('strong');
			place.textContent = (cluster.cities[0] ?? cluster.name).toLowerCase();
			const detail = document.createElement('span');
			detail.textContent = cluster.cities[0]
				? cluster.name.toLowerCase()
				: `${cluster.members.length} ${people}`;
			label.append(place, detail);
			marker.append(label);
		}
		return marker;
	}

	$effect(() => {
		if (!map) return;
		const placed = map;
		const markers = clusters.map((cluster, index) =>
			placed.addMarker({
				...cluster.spot,
				element: markerFor(cluster, index < LABELLED_COUNTRIES),
				anchor: 'center'
			})
		);
		return () => {
			for (const marker of markers) marker.remove();
		};
	});

	$effect(() => {
		if (!map || !spinning) return;
		const turning = map;
		let frame = 0;
		let last = performance.now();
		const turn = (time: number) => {
			const camera = turning.currentCameraPosition();
			turning.jump({
				...camera,
				lon: camera.lon + ((time - last) / 1000) * SPIN_DEGREES_PER_SECOND
			});
			last = time;
			frame = requestAnimationFrame(turn);
		};
		frame = requestAnimationFrame(turn);
		return () => {
			cancelAnimationFrame(frame);
		};
	});

	onMount(() => {
		if (!host) return;
		const container = host;
		let created: COETMap | undefined;
		let disposed = false;
		const scheme = window.matchMedia('(prefers-color-scheme: dark)');
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
		const repaint = () => {
			created?.setPalette(appleMapPalette());
		};

		import('@coet/map')
			.then((lib) => {
				if (disposed) return;
				const fitted = globeZoom(container.clientWidth, container.clientHeight);
				created = new lib.COETMap(container, {
					...MAP_FEATURES,
					camera: { ...START, zoom: fitted },
					palette: appleMapPalette(),
					zoomRange: [fitted - 0.5, MAX_ZOOM],
					onInteraction: () => {
						spinning = false;
					},
					onClick: () => {
						onselect(null);
					}
				});
				map = created;
				spinning = !reduced.matches;
				scheme.addEventListener('change', repaint);
			})
			.catch(() => {
				failed = true;
			});

		return () => {
			disposed = true;
			scheme.removeEventListener('change', repaint);
			created?.destroy();
		};
	});
</script>

<div class="map">
	<div class="canvas" bind:this={host} role="application" aria-label="Globe of members"></div>
	{#if failed}
		<p>The map could not load.</p>
	{:else if map}
		<button
			type="button"
			class="spin"
			aria-pressed={spinning}
			onclick={() => {
				spinning = !spinning;
			}}
		>
			<Icon name={spinning ? 'close' : 'globe'} size={16} />
			{spinning ? 'Stop spinning' : 'Spin'}
		</button>
	{/if}
</div>

<style>
	.map {
		--live: #23a55a;
		position: relative;
		height: 100%;
		min-height: 360px;
		overflow: hidden;
		border-radius: var(--bg-radius-card);
		background: var(--bg-ground);
		isolation: isolate;
	}
	.canvas {
		position: absolute;
		inset: 0;
	}
	p {
		position: absolute;
		top: 12px;
		left: 50%;
		z-index: 1;
		margin: 0;
		padding: 8px 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		font-size: 13px;
		translate: -50% 0;
	}
	.spin {
		display: flex;
		align-items: center;
		gap: 6px;
		position: absolute;
		right: 14px;
		bottom: 14px;
		z-index: 1;
		padding: 6px 14px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink-2);
		font: inherit;
		font-size: 13px;
		cursor: pointer;
	}
	.map :global(.maplibregl-ctrl-attrib.maplibregl-compact) {
		margin: 0 0 8px 8px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: none;
		color: var(--bg-ink-3);
	}
	.map :global(.maplibregl-ctrl-attrib.maplibregl-compact a) {
		color: inherit;
		text-decoration: underline;
	}
	.map :global(.maplibregl-ctrl-attrib-button) {
		background-color: var(--bg-ink-3);
		background-image: none;
		-webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='8.5'/%3E%3Cpath d='M12 11v5'/%3E%3Ccircle cx='12' cy='8' r='.6' fill='black'/%3E%3C/svg%3E")
			center / 20px no-repeat;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='8.5'/%3E%3Cpath d='M12 11v5'/%3E%3Ccircle cx='12' cy='8' r='.6' fill='black'/%3E%3C/svg%3E")
			center / 20px no-repeat;
	}
	.spin:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.map :global(.user-marker) {
		position: relative;
		display: grid;
		place-items: center;
	}
	.map :global(.user-bubble) {
		position: relative;
		display: grid;
		place-items: center;
		box-sizing: border-box;
		padding: 0;
		border: 2px solid var(--bg-card);
		border-radius: 50%;
		background: var(--bg-primary);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-on-primary);
		font-family: var(--bg-sans);
		font-size: 12px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
		transition: scale var(--bg-hover-time) var(--bg-hover-ease);
	}
	.map :global(.user-bubble:hover) {
		scale: 1.08;
	}
	.map :global(.user-bubble.on) {
		outline: 3px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.map :global(.user-bubble:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.map :global(.user-bubble.live)::after {
		position: absolute;
		inset: -6px;
		border: 2px solid var(--live);
		border-radius: 50%;
		content: '';
		pointer-events: none;
	}
	.map :global(.user-label) {
		position: absolute;
		top: 50%;
		left: calc(100% + 10px);
		display: flex;
		flex-direction: column;
		width: max-content;
		color: var(--bg-ink);
		font-size: 13px;
		line-height: 1.2;
		pointer-events: none;
		text-shadow: 0 1px 6px var(--bg-ground);
		translate: 0 -50%;
	}
	.map :global(.user-label strong) {
		font-weight: 500;
	}
	.map :global(.user-label span) {
		color: var(--bg-ink-3);
		font-size: 11px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.map :global(.user-bubble.live)::after {
			animation: live-ring 2s ease-out infinite;
		}
	}
	@keyframes live-ring {
		from {
			opacity: 0.9;
			scale: 0.8;
		}
		to {
			opacity: 0;
			scale: 1.6;
		}
	}
</style>
