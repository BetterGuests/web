<script lang="ts">
	import type { ListingSetup } from '#lib/api/listingMedia.ts';
	import { priceInput } from '#lib/stays/listingMedia.ts';

	let { setup }: { setup: ListingSetup } = $props();

	const PREVIEW_PHOTOS = 5;

	const photos = $derived(
		setup.photos.filter((photo) => photo.screening !== 'refused').slice(0, PREVIEW_PHOTOS)
	);
	const hidden = $derived(setup.photos.length - photos.length);

	function counted(count: number, noun: string): string {
		return count > 0 ? `${count} ${noun}${count === 1 ? '' : 's'}` : '';
	}

	const summary = $derived(
		[
			counted(setup.facts.maxGuests, 'guest'),
			counted(setup.facts.bedrooms, 'bedroom'),
			counted(setup.facts.beds, 'bed'),
			counted(setup.facts.bathrooms, 'bath')
		]
			.filter(Boolean)
			.join(' · ')
	);
</script>

<article class="preview" aria-label="Listing preview">
	<ul class="photos">
		{#each photos as photo, index (photo.id)}
			<li>
				<img src={photo.url} alt={photo.altText || `Listing photo ${index + 1}`} />
			</li>
		{/each}
	</ul>
	<div class="text">
		{#if setup.facts.title}<h2>{setup.facts.title}</h2>{/if}
		{#if setup.facts.city}<p>{setup.facts.city}</p>{/if}
		{#if summary}<p>{summary}</p>{/if}
		{#if setup.nightlyCents > 0}
			<p class="price">
				<strong>${priceInput(setup.nightlyCents)}</strong> night{#if setup.cleaningFeeCents > 0}
					+ ${priceInput(setup.cleaningFeeCents)} cleaning fee{/if}
			</p>
		{/if}
		{#if hidden > 0}<p>{hidden} more {hidden === 1 ? 'photo' : 'photos'}</p>{/if}
	</div>
</article>

<style>
	.preview {
		overflow: hidden;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.photos {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.photos li:first-child {
		grid-column: 1 / -1;
	}
	img {
		display: block;
		width: 100%;
		aspect-ratio: 1;
		object-fit: cover;
		background: var(--bg-sunken);
	}
	li:first-child img {
		aspect-ratio: 16 / 9;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 16px;
	}
	h2 {
		margin: 0;
		font-size: 20px;
		font-weight: 500;
		letter-spacing: -0.03em;
		overflow-wrap: anywhere;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.price {
		color: var(--bg-ink);
		font-size: 16px;
	}
</style>
