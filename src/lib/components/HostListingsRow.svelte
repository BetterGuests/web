<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { resolve } from '$app/paths';
	import { dragScroll } from '#lib/dragScroll.ts';
	import RowArrows from '#lib/brand/components/RowArrows.svelte';
	import type { HostListing } from '#lib/stays/hostListings.ts';

	interface Props {
		listings: readonly HostListing[];
	}

	let { listings }: Props = $props();

	let section = $state<HTMLElement>();
</script>

<section class="section" aria-labelledby="host-listings-title" bind:this={section}>
	<header class="head">
		<h2 id="host-listings-title" class="title">Your places</h2>
		<RowArrows scope={section} />
	</header>
	<ul class="bg-stay-list bleed" use:dragScroll>
		{#each listings as listing (listing.id)}
			<li class="bg-stay-item">
				<a
					class="card"
					href={listing.published
						? resolve('/stays/[id]', { id: listing.id })
						: resolve('/hosting/listings/[listingId]/proof', { listingId: listing.id })}
					draggable="false"
				>
					<img src="/icons/house.webp" alt="" width="96" height="96" draggable="false" />
					<span class="name">{listing.title}</span>
					<span class="meta">{listing.city}</span>
					<span class="next">{listing.published ? 'View listing' : 'Continue setup'}</span>
				</a>
			</li>
		{/each}
	</ul>
	<p class="note">This list is saved on this device.</p>
</section>

<style>
	.section {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	.bleed {
		margin-inline: calc(-1 * var(--bg-page-x));
		padding-inline: var(--bg-page-x);
		scroll-padding-inline: var(--bg-page-x);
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
	.card {
		display: flex;
		flex-direction: column;
		gap: 4px;
		box-sizing: border-box;
		height: 100%;
		padding: 20px;
		border-radius: var(--bg-radius-photo);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		color: var(--bg-ink);
		text-decoration: none;
	}
	.card:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	img {
		width: 96px;
		height: 96px;
		margin-bottom: 8px;
		object-fit: contain;
	}
	.name,
	.meta {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.name {
		font-size: 16px;
		font-weight: 500;
	}
	.meta,
	.note {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.next {
		margin-top: 12px;
		font-size: 14px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.note {
		margin: 0;
	}
</style>
