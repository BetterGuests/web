<!--
	BetterGuests ListingCard (Svelte 5). Matches "Component — Listing card" on the design canvas.
	Requires tokens.css and the Newsreader + Geist fonts loaded once at the app root.
	Takes display-ready values: format prices and build the meta line in the app.

	<ListingCard
		href="/stays/123"
		title="Emerald Escape"
		imageUrl={listing.photos[0]?.url}
		meta="West Sedona · 3 beds"
		rating={5.0}
		reviewCount={128}
		price="$386"
		was="$465"
		saving="17% off"
		verified
		favorite={saved}
		onfavoritetoggle={() => (saved = !saved)}
	/>
-->
<script>
	import { CONFETTI_PALETTE, prefersReducedMotion } from './celebrate.js';

	/**
	 * @typedef {Object} Props
	 * @property {string} href Where the card goes when clicked.
	 * @property {string} title Listing name. Also the link's accessible name.
	 * @property {string} [imageUrl]
	 * @property {string} [imageAlt] Leave empty if the title already describes the photo.
	 * @property {string} [meta] One line, e.g. "West Sedona · 3 beds".
	 * @property {number | null} [rating] Average out of 5, shown with one decimal.
	 * @property {number} [reviewCount] 0 shows "New".
	 * @property {string} [price] Pre-formatted, e.g. "$386".
	 * @property {string} [was] Price before the member saving, struck through.
	 * @property {string} [saving] Member saving, e.g. "17% off". Green, because savings are trust.
	 * @property {string} [priceUnit]
	 * @property {boolean} [verified] Shows the "Verified host" glass chip.
	 * @property {string} [badge] Other short chip (used only when not verified).
	 * @property {boolean} [favorite]
	 * @property {() => void} [onfavoritetoggle] Omit to hide the heart.
	 * @property {'eager' | 'lazy'} [loading] Use "eager" for cards above the fold.
	 */

	/** @type {Props} */
	let {
		href,
		title,
		imageUrl,
		imageAlt = '',
		meta,
		rating = null,
		reviewCount = 0,
		price,
		was,
		saving,
		priceUnit = 'night',
		verified = false,
		badge,
		favorite = false,
		onfavoritetoggle,
		loading = 'lazy'
	} = $props();

	const BURST_COUNT = 10;
	const BURST_DURATION = 560; // ms, shared by the CSS animation and the cleanup timer

	let imageFailed = $state(false);
	const showImage = $derived(!!imageUrl && !imageFailed);
	const ratingText = $derived(rating != null && reviewCount > 0 ? rating.toFixed(1) : null);

	/** @type {Array<{ id: number, particles: Array<{ angle: number, distance: number, size: number, color: string }> }>} */
	let bursts = $state([]);
	let burstId = 0;

	function toggleFavorite() {
		// Celebrate saving only, never un-saving.
		if (!favorite && !prefersReducedMotion()) {
			const id = ++burstId;
			bursts.push({
				id,
				particles: Array.from({ length: BURST_COUNT }, (_, i) => ({
					// Even spread around the heart plus a little jitter, so it never clumps.
					angle: (360 / BURST_COUNT) * i + (Math.random() * 16 - 8),
					distance: i % 2 ? 22 + Math.random() * 6 : 30 + Math.random() * 8,
					size: i % 2 ? 4 : 6,
					color: CONFETTI_PALETTE[i % CONFETTI_PALETTE.length]
				}))
			});
			// One timer per burst, not one per particle.
			setTimeout(() => (bursts = bursts.filter((b) => b.id !== id)), BURST_DURATION + 200);
		}
		onfavoritetoggle?.();
	}
</script>

<article class="bg-listing-card">
	<div class="media">
		{#if showImage}
			<img
				src={imageUrl}
				alt={imageAlt}
				{loading}
				decoding="async"
				onerror={() => (imageFailed = true)}
			/>
		{:else}
			<div class="placeholder" aria-hidden="true"></div>
		{/if}

		{#if verified}
			<span class="chip glass">
				<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--bg-verified-ink)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
					><path
						d="M12 2.5l2.4 1.7 2.9-.2.9 2.8 2.4 1.7-.9 2.8.9 2.8-2.4 1.7-.9 2.8-2.9-.2L12 21.5l-2.4-1.7-2.9.2-.9-2.8-2.4-1.7.9-2.8-.9-2.8 2.4-1.7.9-2.8 2.9.2z"
					/><path d="M8.6 12.2l2.3 2.3 4.6-4.7" /></svg
				>Verified host
			</span>
		{:else if badge}
			<span class="chip glass">{badge}</span>
		{/if}
	</div>

	{#if onfavoritetoggle}
		<!-- Outside .media so the burst isn't clipped by the photo's rounded corners. -->
		<button
			type="button"
			class="favorite glass"
			class:on={favorite}
			aria-label="Save {title}"
			aria-pressed={favorite}
			onclick={toggleFavorite}
			style:--burst-duration="{BURST_DURATION}ms"
		>
			<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
				<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
			</svg>
			{#each bursts as burst (burst.id)}
				<span class="ring" aria-hidden="true"></span>
				{#each burst.particles as p, i (i)}
					<span
						class="spark"
						aria-hidden="true"
						style:--angle="{p.angle}deg"
						style:--distance="{p.distance}px"
						style:--size="{p.size}px"
						style:background={p.color}
					></span>
				{/each}
			{/each}
		</button>
	{/if}

	<div class="body">
		<div class="title-row">
			<h3 class="title"><a class="link" {href}>{title}</a></h3>
			{#if ratingText}
				<span class="rating">
					<span aria-hidden="true">★ {ratingText}</span>
					<span class="sr-only">Rated {ratingText} out of 5 from {reviewCount} reviews</span>
				</span>
			{:else if reviewCount === 0}
				<span class="rating">New</span>
			{/if}
		</div>
		{#if meta}<p class="meta">{meta}</p>{/if}
		{#if price}
			<p class="price">
				{#if was}<s class="was"><span class="sr-only">Was </span>{was}</s>{' '}{/if}<strong>{price}</strong>
				{priceUnit}{#if saving}<span class="saving"> · {saving}</span>{/if}
			</p>
		{/if}
	</div>
</article>

<style>
	.bg-listing-card {
		--card-radius: var(--bg-radius-card);
		--card-padding: 16px;
		--media-radius: calc(var(--card-radius) - var(--card-padding));
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
		padding: var(--card-padding) var(--card-padding) 20px;
		border-radius: var(--card-radius);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		font-family: var(--bg-sans);
		color: var(--bg-ink);
	}

	.media {
		position: relative;
		aspect-ratio: 7 / 6;
		overflow: hidden;
		border-radius: var(--media-radius);
		background: var(--bg-sunken);
	}
	img,
	.placeholder {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.placeholder {
		background:
			radial-gradient(70% 55% at 72% 22%, rgba(255, 236, 204, 0.95) 0%, rgba(255, 236, 204, 0) 60%),
			radial-gradient(80% 60% at 18% 100%, rgba(60, 44, 30, 0.85) 0%, rgba(60, 44, 30, 0) 65%),
			linear-gradient(165deg, #d8b88e 0%, #a47f57 55%, #6e5137 100%);
	}
	/* Photos scale 1.00 → 1.03 on hover. */
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		img,
		.placeholder {
			transition: scale var(--bg-card-time) var(--bg-card-ease);
		}
		.bg-listing-card:hover img,
		.bg-listing-card:hover .placeholder {
			scale: 1.03;
		}
	}

	/* Frost · light: only ever over photography. */
	.glass {
		background: var(--bg-glass);
		backdrop-filter: blur(18px) saturate(1.4);
		-webkit-backdrop-filter: blur(18px) saturate(1.4);
		box-shadow: inset 0 0 0 1px var(--bg-glass-edge);
	}

	.chip {
		position: absolute;
		top: 12px;
		left: 12px;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		height: 28px;
		padding: 0 11px 0 8px;
		border-radius: var(--bg-radius-pill);
		color: var(--bg-ink);
		font-size: 12px;
		font-weight: 500;
	}

	/* Sits above the stretched link so it gets its own clicks. */
	.favorite {
		position: absolute;
		z-index: 1;
		top: calc(var(--card-padding) + 10px);
		right: calc(var(--card-padding) + 10px);
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		color: var(--bg-ink);
		cursor: pointer;
	}
	/* 44px touch target around the 36px circle. */
	.favorite::before {
		content: '';
		position: absolute;
		inset: -4px;
	}
	.favorite svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linejoin: round;
		transition: fill var(--bg-hover-time) var(--bg-hover-ease);
	}
	.favorite.on svg {
		fill: currentColor;
	}
	.favorite:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.favorite {
			transition:
				scale var(--bg-hover-time) var(--bg-hover-ease),
				background-color var(--bg-hover-time) var(--bg-hover-ease);
		}
		.favorite svg {
			transition:
				fill var(--bg-hover-time) var(--bg-hover-ease),
				color var(--bg-hover-time) var(--bg-hover-ease),
				scale var(--bg-hover-time) var(--bg-hover-ease);
		}
		.bg-listing-card:hover .favorite {
			scale: 1.04;
		}
		.favorite:hover {
			scale: 1.14;
		}
		.favorite:hover svg {
			fill: color-mix(in srgb, var(--bg-accent) 35%, transparent);
			color: var(--bg-accent);
			animation: heart-beat 900ms var(--bg-card-ease) infinite;
		}
		.favorite.on:hover svg {
			fill: currentColor;
		}
		.favorite:active {
			scale: 0.92;
		}
	}
	@keyframes heart-beat {
		0%,
		60%,
		100% {
			scale: 1;
		}
		18% {
			scale: 1.18;
		}
		36% {
			scale: 1.04;
		}
	}

	/* Heart burst: a ring and a donut of sparks, spread evenly, fading out. Nothing bounces. */
	.spark,
	.ring {
		position: absolute;
		inset: 0;
		margin: auto;
		pointer-events: none;
		user-select: none;
	}
	.spark {
		width: var(--size);
		height: var(--size);
		border-radius: 50%;
		opacity: 0;
	}
	.ring {
		width: 36px;
		height: 36px;
		border: 1.5px solid var(--bg-accent);
		border-radius: 50%;
		opacity: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		.favorite.on svg {
			animation: heart-in var(--bg-card-time) var(--bg-card-ease);
		}
		.spark {
			animation:
				spark-fly var(--burst-duration) var(--bg-card-ease) forwards,
				spark-fade var(--burst-duration) ease-in forwards;
		}
		.ring {
			animation: ring-out calc(var(--burst-duration) * 0.7) ease-out forwards;
		}
	}
	@keyframes heart-in {
		from {
			scale: 0.7;
		}
	}
	@keyframes spark-fly {
		from {
			transform: rotate(var(--angle)) translateX(8px) scale(1);
		}
		to {
			transform: rotate(var(--angle)) translateX(var(--distance)) scale(0.4);
		}
	}
	@keyframes spark-fade {
		0%,
		50% {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}
	@keyframes ring-out {
		from {
			opacity: 0.8;
			scale: 0.6;
		}
		to {
			opacity: 0;
			scale: 1.5;
		}
	}

	.body {
		display: flex;
		flex-direction: column;
		gap: 3px;
		min-width: 0;
	}
	.title-row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px;
	}
	.title {
		margin: 0;
		min-width: 0;
		overflow: hidden;
		font-family: var(--bg-serif);
		font-size: 24px;
		font-weight: 400;
		font-optical-sizing: auto;
		letter-spacing: -0.03em;
		line-height: 1.1;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.link {
		color: inherit;
		text-decoration: none;
	}
	/* Stretch the link over the whole card. */
	.link::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--card-radius);
	}
	.link:focus-visible {
		outline: none;
	}
	.link:focus-visible::after {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
	}

	.rating {
		flex-shrink: 0;
		font-size: 13px;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.meta {
		margin: 0;
		overflow: hidden;
		color: var(--bg-ink-2);
		font-size: 13px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.price {
		margin: 0;
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	.price strong {
		font-weight: 600;
	}
	.was {
		color: var(--bg-ink-3);
	}
	.saving {
		color: var(--bg-verified-ink);
		font-size: 12px;
		font-weight: 500;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}
</style>
