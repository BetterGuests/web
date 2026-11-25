<script lang="ts">
	interface Props {
		images: string[];
		alt?: string;
		loading?: 'eager' | 'lazy';
	}

	let { images, alt = '', loading = 'lazy' }: Props = $props();

	let failed = $state<string[]>([]);
	let index = $state(0);

	const photos = $derived(images.filter((url) => url && !failed.includes(url)));
	const last = $derived(photos.length - 1);
	const current = $derived(Math.min(index, Math.max(last, 0)));

	function go(step: number) {
		index = Math.min(Math.max(current + step, 0), last);
	}
</script>

{#if photos.length === 0}
	<div class="placeholder" aria-hidden="true"></div>
{:else}
	<div class="track" style:--index={current}>
		{#each photos as url, i (i)}
			<div class="slide">
				<img
					class="photo"
					src={url}
					{alt}
					loading={i === 0 ? loading : 'lazy'}
					decoding="async"
					onerror={() => (failed = [...failed, url])}
				/>
			</div>
		{/each}
	</div>
	{#if photos.length > 1}
		<button
			type="button"
			class="arrow prev"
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
	{/if}
{/if}

<style>
	.track {
		--rest-scale: 1.02;
		--hover-scale: 1.05;
	}
	.track {
		display: flex;
		width: 100%;
		height: 100%;
		translate: calc(var(--index) * -100%) 0;
		scale: var(--rest-scale);
	}
	.slide {
		flex: 0 0 100%;
		min-width: 0;
		height: 100%;
		overflow: hidden;
	}
	.photo,
	.placeholder {
		display: block;
		width: 100%;
		height: 100%;
		max-width: none;
		object-fit: cover;
	}
	.placeholder {
		background:
			radial-gradient(70% 55% at 72% 22%, rgba(255, 236, 204, 0.95) 0%, rgba(255, 236, 204, 0) 60%),
			radial-gradient(80% 60% at 18% 100%, rgba(60, 44, 30, 0.85) 0%, rgba(60, 44, 30, 0) 65%),
			linear-gradient(165deg, #d8b88e 0%, #a47f57 55%, #6e5137 100%);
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
		-webkit-backdrop-filter: blur(18px) saturate(1.4);
		box-shadow: inset 0 0 0 1px var(--bg-glass-edge);
		color: #1f1b16;
		cursor: pointer;
		translate: 0 -50%;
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
	@media (hover: none) {
		.arrow:disabled {
			opacity: 0.4;
		}
	}
	@media (hover: hover) {
		.arrow {
			opacity: 0;
		}
		:global(.bg-listing-card:hover) .arrow,
		:global(.tile:hover) .arrow,
		.arrow:focus-visible {
			opacity: 1;
		}
		:global(.bg-listing-card:hover) .arrow:disabled,
		:global(.tile:hover) .arrow:disabled {
			opacity: 0.4;
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.track {
			transition:
				translate var(--bg-card-time) var(--bg-card-ease),
				scale var(--bg-card-time) var(--bg-card-ease);
		}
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
