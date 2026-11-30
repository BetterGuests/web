<script lang="ts">
	import { resolve } from '$app/paths';
	import CreateCard from '#lib/components/CreateCard.svelte';
	import ListingRemoval from '#lib/components/ListingRemoval.svelte';
	import SelectableListingCard from '#lib/components/SelectableListingCard.svelte';
	import SelectionControls from '#lib/components/SelectionControls.svelte';
	import type { AskToDelete, HostListing } from '#lib/stays/hostListings.ts';
	import { toggleAll, toggleOne } from '#lib/ui/selection.ts';

	interface Props {
		listings: readonly HostListing[];
		ondeleted: (ids: readonly string[]) => void;
	}

	let { listings, ondeleted }: Props = $props();

	let selecting = $state(false);
	let selected = $state<string[]>([]);

	const ids = $derived(listings.map((listing) => listing.id));
	const chosen = $derived(listings.filter((listing) => selected.includes(listing.id)));

	function toggleSelecting() {
		selecting = !selecting;
		selected = [];
	}

	function drop(gone: readonly string[]) {
		selected = selected.filter((entry) => !gone.includes(entry));
		ondeleted(gone);
	}
</script>

<ListingRemoval ondeleted={drop} onfinished={() => (selecting = false)}>
	{#snippet children(ask: AskToDelete)}
		<section class="section" aria-labelledby="host-listings-title">
			<header class="head">
				<h2 id="host-listings-title" class="title">Your places</h2>
				<div class="tools">
					{#if listings.length > 1 || selecting}
						<SelectionControls
							active={selecting}
							count={chosen.length}
							total={listings.length}
							ontoggle={toggleSelecting}
							onall={() => (selected = toggleAll(selected, ids))}
							ondelete={() => {
								ask(chosen);
							}}
						/>
					{/if}
				</div>
			</header>
			<ul class="places">
				{#each listings as listing (listing.id)}
					<li class="card">
						<SelectableListingCard
							{listing}
							{selecting}
							selected={selected.includes(listing.id)}
							ontoggle={() => (selected = toggleOne(selected, listing.id))}
							ondelete={() => {
								ask([listing]);
							}}
						/>
					</li>
				{/each}
				<li>
					<CreateCard label="Create listing" href={resolve('/hosting/new')} />
				</li>
			</ul>
		</section>
	{/snippet}
</ListingRemoval>

<style>
	.section {
		container-type: inline-size;
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.title {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: 19px;
		font-weight: 500;
		letter-spacing: -0.01em;
		line-height: 1.2;
	}
	.head .title {
		white-space: nowrap;
	}
	.tools {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.card {
		min-width: 0;
	}
	.places {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	@container (min-width: 560px) {
		.places {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
