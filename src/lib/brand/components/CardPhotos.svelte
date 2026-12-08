<script lang="ts">
	interface Props {
		images: string[];
		alt?: string;
		loading?: 'eager' | 'lazy';
		dots?: boolean;
	}

	let { images, alt = '', loading = 'lazy', dots: showDots = false }: Props = $props();

	let failed = $state<string[]>([]);
	let loaded = $state<string[]>([]);

	function markLoaded(url: string) {
		if (!loaded.includes(url)) loaded = [...loaded, url];
	}

	function watchCached(url: string) {
		return (img: HTMLImageElement) => {
			if (img.complete && img.naturalWidth > 0) markLoaded(url);
		};
	}
	let index = $state(0);
	let primed = $state(false);
	let track = $state<HTMLDivElement>();

	const photos = $derived(images.filter((url) => url && !failed.includes(url)));
	const last = $derived(photos.length - 1);
	const current = $derived(Math.min(index, Math.max(last, 0)));

	function prime() {
		primed = true;
	}

	const loadingFor = (i: number) => {
		if (i === 0) return loading;
		return primed && Math.abs(i - current) <= 1 ? 'eager' : 'lazy';
	};

	function go(step: number) {
		prime();
		if (!track) return;
		const target = Math.min(Math.max(current + step, 0), last);
		const instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
		track.scrollTo({ left: target * track.clientWidth, behavior: instant ? 'auto' : 'smooth' });
	}

	let frame = 0;
	function onScroll() {
		prime();
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(() => {
			if (!track || track.clientWidth === 0) return;
			index = Math.round(track.scrollLeft / track.clientWidth);
		});
	}

	const DOT_WINDOW = 5;
	const windowStart = $derived(
		Math.min(
			Math.max(current - Math.floor(DOT_WINDOW / 2), 0),
			Math.max(photos.length - DOT_WINDOW, 0)
		)
	);
	const dots = $derived(
		Array.from({ length: Math.min(photos.length, DOT_WINDOW) }, (_, i) => {
			const photo = windowStart + i;
			const edge = (i === 0 && windowStart > 0) || (i === DOT_WINDOW - 1 && photo < last);
			return { photo, active: photo === current, edge };
		})
	);
</script>

{#if photos.length === 0}
	<div class="placeholder" aria-hidden="true"></div>
{:else}
	<div
		class="track"
		role="presentation"
		bind:this={track}
		onscroll={onScroll}
		onpointerenter={prime}
		onpointerdown={prime}
	>
		{#each photos as url, i (i)}
			<div class="slide" class:ready={loaded.includes(url)}>
				<div class="shimmer" aria-hidden="true"></div>
				<img
					class="photo"
					src={url}
					{alt}
					loading={loadingFor(i)}
					decoding="async"
					onload={() => {
						markLoaded(url);
					}}
					onerror={() => (failed = [...failed, url])}
					{@attach watchCached(url)}
				/>
			</div>
		{/each}
	</div>
	{#if photos.length > 1}
		<button
			type="button"
			class="arrow prev"
			onpointerenter={prime}
			onpointerdown={prime}
			onfocus={prime}
			aria-label="Previous photo"
			disabled={current === 0}
			onclick={() => {
				go(-1);
			}}
		>
			<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"
				><path d="M15 5l-7 7 7 7" /></svg
			>
		</button>
		<button
			type="button"
			class="arrow next"
			onpointerenter={prime}
			onpointerdown={prime}
			onfocus={prime}
			aria-label="Next photo"
			disabled={current === last}
			onclick={() => {
				go(1);
			}}
		>
			<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"
				><path d="M9 5l7 7-7 7" /></svg
			>
		</button>
		{#if showDots}
			<div class="dots" aria-hidden="true">
				{#each dots as dot (dot.photo)}
					<span class="dot" class:active={dot.active} class:edge={dot.edge}></span>
				{/each}
			</div>
		{/if}
	{/if}
{/if}

<style>
	.track {
		--rest-scale: 1.02;
		--hover-scale: 1.05;
	}
	.dots {
		position: absolute;
		z-index: 1;
		bottom: 12px;
		left: 50%;
		display: flex;
		align-items: center;
		gap: 6px;
		height: 6px;
		translate: -50% 0;
		pointer-events: none;
	}
	@media (min-width: 721px) {
		.dots {
			display: none;
		}
	}
	.dot {
		width: 6px;
		height: 6px;
		border-radius: var(--bg-radius-pill);
		background: rgba(255, 255, 255, 0.6);
		box-shadow: 0 0 4px rgba(0, 0, 0, 0.25);
	}
	.dot.edge {
		width: 4px;
		height: 4px;
	}
	.dot.active {
		width: 18px;
		background: #fff;
	}
	.track {
		display: flex;
		width: 100%;
		height: 100%;
		overflow-x: auto;
		overflow-y: hidden;
		overscroll-behavior-x: contain;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
		scale: var(--rest-scale);
	}
	.track::-webkit-scrollbar {
		display: none;
	}
	.slide {
		position: relative;
		flex: 0 0 100%;
		scroll-snap-align: start;
		scroll-snap-stop: always;
		min-width: 0;
		height: 100%;
		overflow: hidden;
	}
	.slide,
	.placeholder {
		background: var(--bg-sunken);
	}
	.shimmer {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			100deg,
			transparent 30%,
			color-mix(in srgb, var(--bg-ink) 4%, var(--bg-sunken)) 50%,
			transparent 70%
		);
		translate: -100% 0;
		pointer-events: none;
	}
	.ready .shimmer {
		opacity: 0;
	}
	.slide .photo {
		position: relative;
		opacity: 0;
	}
	.ready .photo {
		opacity: 1;
	}
	.photo,
	.placeholder {
		display: block;
		width: 100%;
		height: 100%;
		max-width: none;
		object-fit: cover;
	}
	.arrow {
		position: absolute;
		z-index: 1;
		top: 50%;
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-glass);
		backdrop-filter: blur(18px) saturate(1.4);
		box-shadow: inset 0 0 0 1px var(--bg-glass-edge);
		color: #1f1b16;
		cursor: pointer;
		translate: 0 -50%;
		opacity: 0;
		pointer-events: none;
	}
	.arrow::before {
		content: '';
		position: absolute;
		inset: -6px;
	}
	.arrow svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.arrow:disabled {
		cursor: default;
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .arrow {
			color: #fff;
		}
	}
	:global(:root[data-theme='dark']) .arrow {
		color: #fff;
	}
	.prev {
		left: 12px;
	}
	.next {
		right: 12px;
	}
	.arrow:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.arrow:focus-visible {
		opacity: 1;
	}
	@media (hover: hover) and (min-width: 721px) {
		:global(.bg-listing-card:hover) .arrow,
		:global(.tile:hover) .arrow {
			opacity: 1;
			pointer-events: auto;
		}
		:global(.bg-listing-card:hover) .arrow:disabled,
		:global(.tile:hover) .arrow:disabled {
			opacity: 0.4;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.shimmer {
			animation: skeleton-sweep var(--motion-shimmer, 1800ms) ease-in-out infinite;
			transition: opacity 400ms ease-out;
		}
		.ready .photo {
			animation: photo-develop 700ms cubic-bezier(0.22, 1, 0.36, 1) both;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.slide .photo {
			transition: opacity 250ms ease-out;
		}
	}
	@keyframes skeleton-sweep {
		from {
			translate: -100% 0;
		}
		to {
			translate: 100% 0;
		}
	}
	@keyframes photo-develop {
		from {
			opacity: 0;
			filter: blur(14px) saturate(1.4) brightness(1.08);
			scale: 1.06;
		}
		60% {
			opacity: 1;
		}
		to {
			opacity: 1;
			filter: none;
			scale: 1;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.track {
			transition: scale var(--bg-card-time) var(--bg-card-ease);
		}
		.dot {
			transition:
				width var(--bg-card-time) var(--bg-card-ease),
				background-color var(--bg-card-time) var(--bg-card-ease);
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.arrow {
			transition:
				opacity var(--bg-hover-time) var(--bg-hover-ease),
				scale var(--bg-hover-time) var(--bg-hover-ease);
		}
		.arrow:not(:disabled):hover {
			scale: 1.1;
		}
		.arrow:not(:disabled):active {
			scale: 0.92;
		}
		:global(.bg-listing-card:hover) .track,
		:global(.tile:hover) .track {
			scale: var(--hover-scale);
		}
	}
</style>
