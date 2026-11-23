<script lang="ts">
	import { resolve } from '$app/paths';
	import CardPhotos from './CardPhotos.svelte';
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
		price?: string;
		was?: string;
		saving?: string;
		priceUnit?: string;
		verified?: boolean;
		badge?: string;
		favorite?: boolean;
		onfavoritetoggle?: (celebrate: () => void) => unknown;
		loading?: 'eager' | 'lazy';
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
		price,
		was,
		saving,
		priceUnit = 'night',
		verified = false,
		badge,
		favorite = false,
		onfavoritetoggle,
		loading = 'lazy'
	}: Props = $props();

	const photos = $derived(images?.length ? images : imageUrl ? [imageUrl] : []);
	const ratingText = $derived(rating != null && reviewCount > 0 ? rating.toFixed(1) : null);
	const isNew = $derived(reviewCount === 0);
</script>

<article class="bg-listing-card">
	<div class="media">
		<CardPhotos images={photos} alt={imageAlt} {loading} />

		{#if verified}
			<TagChip label="Verified host" />
		{:else if badge}
			<TagChip label={badge} />
		{:else if isNew}
			<TagChip label="New" />
		{/if}
	</div>

	{#if onfavoritetoggle}
		<FavoriteButton
			{title}
			{favorite}
			ontoggle={onfavoritetoggle}
			inset="calc(var(--card-padding) + 12px)"
		/>
	{/if}

	<div class="body">
		<div class="title-row">
			<h3 class="title"><a class="link" href={resolve(href)}>{title}</a></h3>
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
