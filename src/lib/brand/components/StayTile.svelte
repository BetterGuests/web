<script lang="ts">
	import './stay-row.css';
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
		note?: string;
		price?: string;
		was?: string;
		saving?: string;
		favorite?: boolean;
		onfavoritetoggle?: (celebrate: () => void) => unknown;
		rating?: number | null;
		reviewCount?: number;
		badge?: string;
		loading?: 'eager' | 'lazy';
	}

	let {
		href,
		title,
		imageUrl,
		images,
		imageAlt = '',
		meta,
		note,
		price,
		was,
		saving,
		favorite = false,
		onfavoritetoggle,
		rating = null,
		reviewCount = 0,
		badge,
		loading = 'lazy'
	}: Props = $props();

	const photos = $derived(images?.length ? images : imageUrl ? [imageUrl] : []);
	const metaSeparator = $derived(meta && price ? ' · ' : '');
	const isNew = $derived(reviewCount === 0);
	const ratingText = $derived(rating != null && reviewCount > 0 ? rating.toFixed(1) : null);
</script>

<article class="bg-stay-tile tile">
	<div class="bg-stay-media">
		<CardPhotos images={photos} alt={imageAlt} {loading} />
		{#if badge}
			<TagChip label={badge} />
		{:else if isNew}
			<TagChip label="New" />
		{/if}
	</div>
	{#if onfavoritetoggle}
		<FavoriteButton {title} {favorite} ontoggle={onfavoritetoggle} />
	{/if}
	<div class="bg-stay-body">
		<div class="bg-stay-line">
			<h4 class="title"><a class="link" href={resolve(href)}>{title}</a></h4>
			{#if ratingText}
				<span class="rating">
					<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
						<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
					</svg>
					<span aria-hidden="true">{ratingText}</span>
					<span class="sr-only">Rated {ratingText} out of 5 from {reviewCount} reviews</span>
				</span>
			{/if}
		</div>
		{#if !!meta || !!price}
			<p class="bg-stay-line meta">
				{meta}{metaSeparator}{#if was}<s class="was"><span class="sr-only">Was </span>{was}</s>{/if}
				{#if price}<strong>{price}</strong>{/if}
			</p>
		{/if}
		{#if saving}
			<p class="bg-stay-line note">{saving}</p>
		{:else if note}
			<p class="bg-stay-line note">{note}</p>
		{/if}
	</div>
</article>

<style>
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
		font-weight: 500;
	}
	.was {
		color: var(--bg-ink-3);
	}
	.meta strong {
		color: var(--bg-ink);
		font-weight: 600;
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
