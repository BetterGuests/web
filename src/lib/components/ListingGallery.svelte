<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PhotoTour from '#lib/components/PhotoTour.svelte';
	import type { photoTour } from '#lib/stays/stayPricing.ts';
	import { backdropDrift } from '#lib/ui/parallax.ts';

	interface Props {
		title: string;
		photos: string[];
		sections: ReturnType<typeof photoTour>;
		onback: () => void;
		actions?: Snippet;
		height?: number;
	}

	const PHONE_QUERY = '(max-width: 720px)';

	let { title, photos, sections, onback, actions, height = $bindable(0) }: Props = $props();

	let slide = $state(1);
	let tourOpen = $state(false);
	let viewerIndex = $state(-1);
	let driftsByScript = false;
	let scrolled = $state.raw(0);
	const drift = $derived(backdropDrift(scrolled, height));

	export function openPhoto(index: number) {
		if (window.matchMedia(PHONE_QUERY).matches) tourOpen = true;
		else viewerIndex = index;
	}

	export function openTour() {
		tourOpen = true;
	}

	function trackSlide(event: Event & { currentTarget: HTMLElement }) {
		const strip = event.currentTarget;
		slide = Math.round(strip.scrollLeft / strip.clientWidth) + 1;
	}

	function trackScroll() {
		if (driftsByScript) scrolled = window.scrollY;
	}

	onMount(() => {
		driftsByScript = !CSS.supports('animation-timeline: scroll()');
		trackScroll();
	});
</script>

<svelte:window onscroll={trackScroll} />

<section
	id="photos"
	class="gallery-wrap"
	aria-label="Photos"
	bind:clientHeight={height}
	style:--gallery-drift="{drift}px"
>
	<div class="gallery" onscroll={trackSlide}>
		{#each photos as photo, index (photo)}
			<button
				class="photo-btn"
				type="button"
				aria-label="Open photo {index + 1} of {photos.length}"
				onclick={() => {
					openPhoto(index);
				}}
			>
				<img
					class="photo"
					src={photo}
					alt="{title} photo {index + 1}"
					loading={index < 3 ? 'eager' : 'lazy'}
				/>
			</button>
		{:else}
			<span class="photo-btn" aria-hidden="true"></span>
		{/each}
	</div>
	{#if photos.length}
		<span class="counter">{slide} / {photos.length}</span>
	{/if}
	<div class="float">
		<button class="round" type="button" aria-label="Back" onclick={onback}>
			<Icon name="back" size={20} />
		</button>
		<div class="topbar-right">
			{@render actions?.()}
		</div>
	</div>
	{#if photos.length}
		<button class="show-all" type="button" onclick={openTour}>
			<Icon name="grid" size="lh" />
			Show all photos
		</button>
	{/if}
</section>

<PhotoTour {sections} name={title} bind:tourOpen bind:viewerIndex />

<style>
	.gallery-wrap {
		position: relative;
		scroll-margin-top: 96px;
	}
	.gallery {
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) repeat(2, minmax(0, 1fr));
		grid-template-rows: repeat(2, minmax(0, 1fr));
		gap: 8px;
		height: clamp(300px, 34vw, 440px);
		overflow: hidden;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
	}
	.photo-btn {
		display: block;
		min-width: 0;
		min-height: 0;
		padding: 0;
		overflow: hidden;
		border: 0;
		background: var(--bg-sunken);
		cursor: pointer;
	}
	.photo-btn:first-child {
		grid-row: span 2;
	}
	.photo-btn:nth-child(n + 6) {
		display: none;
	}
	.photo-btn:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.photo {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform var(--bg-card-time) var(--bg-card-ease);
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.photo-btn:hover .photo {
			transform: scale(1.03);
		}
	}
	.counter {
		display: none;
	}
	.show-all {
		position: absolute;
		right: 16px;
		bottom: 16px;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 40px;
		padding: 0 18px;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: var(--bg-radius-pill);
		background: rgba(31, 27, 22, 0.42);
		backdrop-filter: blur(22px) saturate(1.4);
		color: #faf8f3;
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
		user-select: none;
		white-space: nowrap;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.show-all:hover {
		background: rgba(31, 27, 22, 0.6);
	}
	.show-all:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.float {
		display: none;
	}
	.topbar-right {
		--dots-size: 40px;
		--dots-border: 1px solid rgba(255, 255, 255, 0.14);
		--dots-surface: rgba(31, 27, 22, 0.42);
		--dots-ink: #faf8f3;
		display: flex;
		gap: 10px;
	}
	.float :global(.round) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		padding: 0;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: var(--bg-radius-pill);
		background: rgba(31, 27, 22, 0.42);
		backdrop-filter: blur(22px) saturate(1.4);
		box-shadow: var(--shadow-2, var(--bg-shadow-raised));
		color: #faf8f3;
		cursor: pointer;
		user-select: none;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.float :global(.round:hover) {
		background: rgba(31, 27, 22, 0.6);
	}
	.float :global(.round:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@keyframes gallery-delay {
		from {
			translate: 0 0;
		}
		to {
			translate: 0 50%;
		}
	}
	@media (max-width: 720px) {
		.gallery-wrap {
			order: 1;
			margin: 0 calc(-1 * var(--bg-page-x));
			overflow: clip;
		}
		.float {
			position: absolute;
			top: calc(12px + env(safe-area-inset-top));
			right: 16px;
			left: 16px;
			z-index: 2;
			display: flex;
			align-items: center;
			justify-content: space-between;
		}
		.gallery {
			display: flex;
			height: auto;
			overflow-x: auto;
			border-radius: 0;
			scroll-snap-type: x mandatory;
			scrollbar-width: none;
		}
		@media (prefers-reduced-motion: no-preference) {
			.gallery {
				translate: 0 var(--gallery-drift, 0px);
			}
			@supports (animation-timeline: scroll()) {
				.gallery {
					animation-name: gallery-delay;
					animation-timing-function: linear;
					animation-fill-mode: both;
					animation-timeline: scroll(root block);
					animation-range: 0px 75vw;
				}
			}
		}
		.photo-btn,
		.photo-btn:nth-child(n + 6) {
			display: block;
			flex: 0 0 100%;
			aspect-ratio: 4 / 3;
			scroll-snap-align: start;
		}
		.photo-btn:first-child {
			grid-row: auto;
		}
		.counter {
			position: absolute;
			right: 16px;
			bottom: 64px;
			display: block;
			padding: 6px 12px;
			border-radius: var(--bg-radius-pill);
			background: rgba(21, 18, 15, 0.7);
			color: #faf8f3;
			font-size: 13px;
			font-weight: 500;
			pointer-events: none;
		}
		.show-all {
			display: none;
		}
	}
</style>
