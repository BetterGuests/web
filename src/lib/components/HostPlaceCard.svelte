<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { fetchListingSetup } from '#lib/api/listingMedia.ts';
	import Icon from '#lib/components/Icon.svelte';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import { listingProgress, type ListingProgress } from '#lib/stays/listingProgress.ts';

	interface Props {
		listing: HostListing;
		/** Wraps the card in a stroked, shadowed frame. */
		framed?: boolean;
		/** Extra content shown under the name, such as stats. */
		children?: Snippet;
	}

	let { listing, framed = false, children }: Props = $props();

	const RING_RADIUS = 8;
	const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

	let progress = $state<ListingProgress | null>(null);
	let photo = $state('');

	const next = $derived(progress?.next ?? (listing.published ? 'view' : 'publish'));
	const href = $derived.by(() => {
		const params = { listingId: listing.id };
		if (next === 'view') return resolve('/hosting/listings/[listingId]', params);
		if (next === 'photos') return resolve('/hosting/listings/[listingId]/photos', params);
		if (next === 'price') return resolve('/hosting/listings/[listingId]/price', params);
		return resolve('/hosting/listings/[listingId]/publish', params);
	});
	const label = $derived(progress?.label ?? (listing.published ? 'View listing' : 'Continue'));
	const unfinished = $derived(next !== 'view');
	const filled = $derived(progress ? progress.done / progress.total : 0);

	async function loadProgress() {
		try {
			const setup = await fetchListingSetup(listing.id);
			progress = listingProgress(setup);
			photo = setup.photos[0]?.url ?? '';
		} catch {
			progress = null;
		}
	}

	onMount(() => {
		void loadProgress();
	});
</script>

<div class="place" class:framed>
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a class="link" {href} draggable="false">
		<span class="cover">
			{#if photo}
				<img class="photo" src={photo} alt="" draggable="false" />
			{:else}
				<img class="house" src="/icons/house.webp" alt="" draggable="false" />
			{/if}
			{#if unfinished}
				<span class="step">
					{#if progress}
						<svg class="ring" viewBox="0 0 20 20" aria-hidden="true">
							<circle class="track" cx="10" cy="10" r={RING_RADIUS} />
							<circle
								class="fill"
								cx="10"
								cy="10"
								r={RING_RADIUS}
								stroke-dasharray={`${filled * RING_LENGTH} ${RING_LENGTH}`}
							/>
						</svg>
					{/if}
					<span class="step-label">{label}</span>
					<Icon name="chevron" size={14} />
				</span>
			{/if}
		</span>
		<span class="name">{listing.title}</span>
		<span class="meta">{unfinished ? listing.city : `${listing.city} · Published`}</span>
	</a>

	{@render children?.()}
</div>

<style>
	.place {
		min-width: 0;
	}
	.place.framed {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 12px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.link {
		display: flex;
		flex-direction: column;
		gap: 4px;
		color: inherit;
		text-decoration: none;
	}
	.link:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
		border-radius: var(--bg-radius-photo);
	}
	.cover {
		position: relative;
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		margin-bottom: 8px;
		overflow: hidden;
		border-radius: var(--bg-radius-photo);
		background: var(--bg-sunken);
		box-shadow: var(--bg-shadow-raised);
	}
	.photo {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.house {
		width: 56%;
		height: 56%;
		margin-bottom: 24px;
		object-fit: contain;
	}
	.step {
		position: absolute;
		bottom: 10px;
		left: 50%;
		display: flex;
		align-items: center;
		gap: 6px;
		max-width: calc(100% - 20px);
		padding: 7px 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		font-size: 13px;
		font-weight: 600;
		white-space: nowrap;
		translate: -50% 0;
	}
	.ring {
		flex-shrink: 0;
		width: 18px;
		height: 18px;
		rotate: -90deg;
		fill: none;
		stroke-width: 3;
	}
	.track {
		stroke: color-mix(in srgb, var(--bg-ink) 18%, transparent);
	}
	.fill {
		stroke: var(--bg-accent);
		stroke-linecap: round;
	}
	.step-label,
	.name,
	.meta {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.name {
		font-size: 16px;
		font-weight: 600;
		line-height: 1.25;
	}
	.meta {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
</style>
