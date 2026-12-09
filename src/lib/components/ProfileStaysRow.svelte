<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { dragScroll } from '#lib/dragScroll.ts';
	import { StayTile } from '#lib/brand/index.ts';
	import RowArrows from '#lib/brand/components/RowArrows.svelte';
	import { toggleSavedStay } from '#lib/stays/saveToWishlist.svelte.ts';
	import { guestDiscountPercent } from '#lib/stays/guestDiscounts.svelte.ts';
	import { tileFields } from '#lib/stays/stayPricing.ts';
	import type { Stay } from '#lib/stays/types.ts';
	import { isSaved } from '#lib/stays/wishlists.svelte.ts';

	interface Props {
		id: string;
		title: string;
		stays: readonly Stay[];
	}

	let { id, title, stays }: Props = $props();

	const headingId = $derived(`${id}-title`);

	let section = $state<HTMLElement>();
</script>

<section {id} class="section" aria-labelledby={headingId} bind:this={section}>
	<header class="head">
		<h2 id={headingId} class="title">{title}</h2>
		<RowArrows scope={section} />
	</header>
	<ul class="bg-stay-list bleed" use:dragScroll>
		{#each stays as stay, index (stay.id)}
			{@const fields = tileFields(stay, guestDiscountPercent(stay.id))}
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
					discount={fields.discount}
					favorite={isSaved(stay.id)}
					onfavoritetoggle={(celebrate: () => void) =>
						toggleSavedStay(stay.id, { onsaved: celebrate, image: fields.imageUrl })}
					rating={fields.rating}
					reviewCount={fields.reviewCount}
					isNew={fields.isNew}
					badge={fields.badge}
					loading={index < 4 ? 'eager' : 'lazy'}
				/>
			</li>
		{/each}
	</ul>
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
</style>
