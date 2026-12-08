<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import CardPhotos from './CardPhotos.svelte';
	import DiscountChip from './DiscountChip.svelte';
	import FavoriteButton from './FavoriteButton.svelte';
	import TagChip from './TagChip.svelte';

	interface Props {
		href: string;
		title: string;
		imageUrl?: string;
		images?: string[];
		imageAlt?: string;
		meta?: string;
		rating?: number | null;
		reviewCount?: number;
		isNew?: boolean;
		price?: string;
		was?: string;
		saving?: string;
		discount?: string;
		priceUnit?: string;
		verified?: boolean;
		badge?: string;
		favorite?: boolean;
		onfavoritetoggle?: (celebrate: () => void) => unknown;
		loading?: 'eager' | 'lazy';
		photoDots?: boolean;
	}

	let {
		href,
		title,
		imageUrl,
		images,
		imageAlt = '',
		meta,
		rating = null,
		reviewCount = 0,
		isNew = false,
		price,
		was,
		saving,
		discount,
		priceUnit = 'night',
		verified = false,
		badge,
		favorite = false,
		onfavoritetoggle,
		loading = 'lazy',
		photoDots = false
	}: Props = $props();

	const titleId = $props.id();
	const photos = $derived(images?.length ? images : imageUrl ? [imageUrl] : []);
	const ratingText = $derived(rating != null && reviewCount > 0 ? rating.toFixed(1) : null);
</script>

<article class="bg-listing-card">
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div
		class="media"
		onclick={(event) => {
			// The photos sit above the stretched link so they can scroll; a tap still opens the stay.
			if (event.target instanceof Element && event.target.closest('button, a')) return;
			void goto(resolve(href));
		}}
	>
		<CardPhotos images={photos} alt={imageAlt} {loading} dots={photoDots} />

		{#if verified}
			<TagChip label="Verified host" />
		{:else if badge}
			<TagChip label={badge} />
		{:else if isNew}
			<TagChip label="New" />
		{/if}
		{#if discount}
			<DiscountChip label={discount} clearOfSave={!!onfavoritetoggle} />
		{/if}
	</div>

	{#if onfavoritetoggle}
		<FavoriteButton {title} {favorite} ontoggle={onfavoritetoggle} inset="10px" />
	{/if}

	<a class="body link" href={resolve(href)} aria-labelledby={titleId}>
		<div class="title-row">
			<h3 id={titleId} class="title">{title}</h3>
			{#if ratingText}
				<span class="rating">
					<span aria-hidden="true">★ {ratingText}</span>
					<span class="sr-only">Rated {ratingText} out of 5 from {reviewCount} reviews</span>
				</span>
			{/if}
		</div>
		{#if meta}<p class="meta">{meta}</p>{/if}
		{#if price}
			<p class="price">
				{#if was}<s class="was"><span class="sr-only">Was </span>{was}</s>{/if}
				<strong>{price}</strong>
				{priceUnit}{#if saving}<span class="saving"> · {saving}</span>{/if}
			</p>
		{/if}
	</a>
</article>

<style>
	.bg-listing-card {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
		font-family: var(--bg-sans);
		color: var(--bg-ink);
	}

	.media {
		position: relative;
		z-index: 1;
		aspect-ratio: 20 / 19;
		overflow: hidden;
		border-radius: var(--bg-radius-photo);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
	}
	.media :global(.chip) {
		top: 12px;
		left: 12px;
		box-sizing: border-box;
		max-width: calc(100% - 56px);
		overflow: hidden;
		gap: 3px;
		height: 24px;
		padding: 0 9px 0 5px;
		font-size: 11px;
	}
	.media :global(.chip svg) {
		flex-shrink: 0;
		width: 14px;
		height: 14px;
	}
	.media :global(.arrow) {
		width: 28px;
		height: 28px;
	}
	.media :global(.prev) {
		left: 8px;
	}
	.media :global(.next) {
		right: 8px;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		line-height: 18px;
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
		font-family: var(--bg-sans);
		font-size: 14px;
		font-weight: 500;
		line-height: 18px;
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
		corner-shape: var(--bg-corner);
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
		font-size: 12px;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.meta {
		margin: 0;
		overflow: hidden;
		color: var(--bg-ink-2);
		font-size: 12px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.price {
		margin: 0;
		font-size: 13px;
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
		font-size: 11px;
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
