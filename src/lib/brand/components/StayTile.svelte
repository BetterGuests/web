<script>
	import './stay-row.css';

	/**
	 * @typedef {Object} Props
	 * @property {string} href
	 * @property {string} title
	 * @property {string} [imageUrl]
	 * @property {string} [imageAlt]
	 * @property {string} [meta]
	 * @property {string} [note]
	 * @property {number | null} [rating]
	 * @property {number} [reviewCount]
	 * @property {string} [badge]
	 * @property {'eager' | 'lazy'} [loading]
	 */

	/** @type {Props} */
	let {
		href,
		title,
		imageUrl,
		imageAlt = '',
		meta,
		note,
		rating = null,
		reviewCount = 0,
		badge,
		loading = 'lazy'
	} = $props();

	let imageFailed = $state(false);
	const showImage = $derived(!!imageUrl && !imageFailed);
	const ratingText = $derived(rating != null && reviewCount > 0 ? rating.toFixed(1) : null);
</script>

<article class="bg-stay-tile tile">
	<div class="bg-stay-media">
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
		{#if badge}<span class="chip">{badge}</span>{/if}
	</div>
	<div class="bg-stay-body">
		<div class="bg-stay-line">
			<h4 class="title"><a class="link" {href}>{title}</a></h4>
			{#if ratingText}
				<span class="rating">
					<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
						<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
					</svg>
					<span aria-hidden="true">{ratingText}</span>
					<span class="sr-only">Rated {ratingText} out of 5 from {reviewCount} reviews</span>
				</span>
			{:else if reviewCount === 0}
				<span class="rating">New</span>
			{/if}
		</div>
		{#if meta}<p class="bg-stay-line meta">{meta}</p>{/if}
		{#if note}<p class="bg-stay-line note">{note}</p>{/if}
	</div>
</article>

<style>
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
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		img,
		.placeholder {
			transition: scale var(--bg-card-time) var(--bg-card-ease);
		}
		.tile:hover img,
		.tile:hover .placeholder {
			scale: 1.03;
		}
	}

	.chip {
		position: absolute;
		top: 12px;
		left: 12px;
		display: inline-flex;
		align-items: center;
		height: 28px;
		padding: 0 11px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-glass);
		backdrop-filter: blur(18px) saturate(1.4);
		-webkit-backdrop-filter: blur(18px) saturate(1.4);
		box-shadow: inset 0 0 0 1px var(--bg-glass-edge);
		color: var(--bg-ink);
		font-size: 12px;
		font-weight: 500;
	}

	.title {
		min-width: 0;
		margin: 0;
		overflow: hidden;
		font-size: 15px;
		font-weight: 500;
		line-height: var(--stay-line);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.link {
		color: inherit;
		text-decoration: none;
	}
	.link::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--bg-radius-photo);
	}
	.link:focus-visible {
		outline: none;
	}
	.link:focus-visible::after {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
	}

	.rating {
		display: inline-flex;
		flex-shrink: 0;
		align-items: center;
		gap: 4px;
		font-size: 14px;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.rating svg {
		fill: currentColor;
	}

	.meta,
	.note {
		margin: 0;
		justify-content: flex-start;
		overflow: hidden;
		font-size: 14px;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.meta {
		color: var(--bg-ink-2);
	}
	.note {
		color: var(--bg-verified-ink);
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
