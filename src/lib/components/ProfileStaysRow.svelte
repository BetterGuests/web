<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { dragScroll } from '#lib/dragScroll.ts';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { StayTile } from '#lib/brand/index.ts';
	import RowArrows from '#lib/brand/components/RowArrows.svelte';
	import { toggleSavedStay } from '#lib/stays/saveToWishlist.svelte.ts';
	import { tileFields } from '#lib/stays/stayPricing.ts';
	import type { Stay } from '#lib/stays/types.ts';
	import { isSaved } from '#lib/stays/wishlists.svelte.ts';

	interface Props {
		id: string;
		title: string;
		stays: readonly Stay[];
		emptyImage?: string;
		emptyTitle: string;
		emptyText: string;
		loading?: boolean;
	}

	let {
		id,
		title,
		stays,
		emptyImage = '/icons/oak-leaf.png',
		emptyTitle,
		emptyText,
		loading = false
	}: Props = $props();

	const headingId = $derived(`${id}-title`);

	let section = $state<HTMLElement>();
</script>

<section {id} class="section" aria-labelledby={headingId} bind:this={section}>
	<header class="head">
		<h2 id={headingId} class="title">{title}</h2>
		{#if loading}
			<RowArrows inert />
		{:else if stays.length > 0}
			<RowArrows scope={section} />
		{/if}
	</header>
	{#if loading}
		<div class="loading" aria-busy="true">
			<span class="bone wide"></span>
			<span class="bone"></span>
		</div>
	{:else if stays.length === 0}
		<ProfileEmpty image={emptyImage} title={emptyTitle} message={emptyText} />
	{:else}
		<ul class="bg-stay-list bleed" use:dragScroll>
			{#each stays as stay, index (stay.id)}
				{@const fields = tileFields(stay)}
				<li class="bg-stay-item">
					<StayTile
						href={`/stays/${stay.id}`}
						title={stay.title}
						imageUrl={fields.imageUrl}
						images={fields.images}
						meta={fields.meta}
						price={fields.price}
						was={fields.was}
						saving={fields.saving}
						favorite={isSaved(stay.id)}
						onfavoritetoggle={(celebrate: () => void) =>
							toggleSavedStay(stay.id, { onsaved: celebrate, image: fields.imageUrl })}
						rating={fields.rating}
						reviewCount={fields.reviewCount}
						badge={fields.badge}
						loading={index < 4 ? 'eager' : 'lazy'}
					/>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.section {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
		scroll-margin-top: 96px;
	}
	.bleed {
		margin-inline: calc(-1 * var(--bg-page-x));
		padding-inline: var(--bg-page-x);
		scroll-padding-inline: var(--bg-page-x);
		overscroll-behavior-x: auto;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}
	.title {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: 19px;
		font-weight: 500;
		letter-spacing: -0.01em;
		line-height: 1.2;
	}
	.loading {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 20px 0;
	}
	.bone {
		display: block;
		width: 40%;
		height: 14px;
		border-radius: var(--bg-radius-chip);
		background: var(--bg-sunken);
	}
	.bone.wide {
		width: 60%;
		height: 18px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.bone {
			animation: pulse 1.4s ease-in-out infinite;
		}
	}
	@keyframes pulse {
		50% {
			opacity: 0.5;
		}
	}
</style>
