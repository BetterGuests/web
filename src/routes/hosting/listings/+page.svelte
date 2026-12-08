<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { listHostListings } from '#lib/api/hosting.ts';
	import CreateCard from '#lib/components/CreateCard.svelte';
	import ListingRemoval from '#lib/components/ListingRemoval.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import SelectableListingCard from '#lib/components/SelectableListingCard.svelte';
	import SelectionControls from '#lib/components/SelectionControls.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import { dustAway } from '#lib/ui/dustAway.ts';
	import type { AskToDelete, HostListing } from '#lib/stays/hostListings.ts';
	import { toggleAll, toggleOne } from '#lib/ui/selection.ts';
	import HostListingsSkeleton from '#lib/components/skeletons/HostListingsSkeleton.svelte';

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let failure = $state<unknown>(null);
	let listings = $state<HostListing[]>([]);
	let selecting = $state(false);
	let selected = $state<string[]>([]);
	let row = $state<HTMLElement>();

	const ids = $derived(listings.map((listing) => listing.id));
	const chosen = $derived(listings.filter((listing) => selected.includes(listing.id)));

	async function load() {
		phase = 'loading';
		try {
			listings = await listHostListings();
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	function toggleSelecting() {
		selecting = !selecting;
		selected = [];
	}

	async function drop(gone: readonly string[]) {
		const commit = async () => {
			selected = selected.filter((entry) => !gone.includes(entry));
			listings = listings.filter((listing) => !gone.includes(listing.id));
			await tick();
		};
		const cards = [...(row?.querySelectorAll<HTMLElement>('[data-listing-id]') ?? [])].filter(
			(card) => gone.includes(card.dataset.listingId ?? '')
		);
		if (row && cards.length) await dustAway(cards, row, commit);
		else await commit();
	}

	onMount(() => {
		void load();
	});
</script>

<PageShell title="Your listings">
	{#if phase === 'loading'}
		<HostListingsSkeleton />
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else}
		<ListingRemoval ondeleted={drop} onfinished={() => (selecting = false)}>
			{#snippet children(ask: AskToDelete)}
				{#if listings.length}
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
				<ul class="bg-stay-list places" use:dragScroll bind:this={row}>
					{#each listings as listing (listing.id)}
						<li class="bg-stay-item" data-listing-id={listing.id}>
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
					<li class="bg-stay-item">
						<CreateCard label="Create listing" href={resolve('/hosting/new')} />
					</li>
				</ul>
			{/snippet}
		</ListingRemoval>
	{/if}
</PageShell>

<style>
	.places {
		--stay-column: clamp(180px, 44vw, 220px);
	}
</style>
