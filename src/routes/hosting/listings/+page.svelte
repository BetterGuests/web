<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/brand/index.ts';
	import CreateCard from '#lib/components/CreateCard.svelte';
	import HubPage from '#lib/components/HubPage.svelte';
	import ListingRemoval from '#lib/components/ListingRemoval.svelte';
	import PmsImportOverlay from '#lib/components/PmsImportOverlay.svelte';
	import PmsPrompt from '#lib/components/PmsPrompt.svelte';
	import SelectableListingCard from '#lib/components/SelectableListingCard.svelte';
	import SelectionControls from '#lib/components/SelectionControls.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import { getHostHub } from '#lib/stays/hostHub.ts';
	import type { AskToDelete } from '#lib/stays/hostListings.ts';
	import { takePmsPass } from '#lib/stays/pmsHandoff.ts';
	import { notePmsImport } from '#lib/stays/pmsImports.svelte.ts';
	import { toggleAll, toggleOne } from '#lib/ui/selection.ts';

	const hub = getHostHub();

	const signedIn = takePmsPass();
	let importing = $state(signedIn !== null);

	let selecting = $state(false);
	let selected = $state<string[]>([]);

	const listings = $derived(hub.listings);
	const ids = $derived(listings.map((listing) => listing.id));
	const chosen = $derived(listings.filter((listing) => selected.includes(listing.id)));

	function toggleSelecting() {
		selecting = !selecting;
		selected = [];
	}

	function drop(gone: readonly string[]) {
		selected = selected.filter((entry) => !gone.includes(entry));
		hub.forget(gone);
	}
</script>

<HubPage title="Listings">
	<div class="tools">
		<Button variant="secondary" size="md" href={resolve('/hosting/discounts')}>
			Guest discounts
		</Button>
	</div>
	<PmsPrompt onimported={notePmsImport} />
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
			<ul class="bg-stay-list places" use:dragScroll>
				{#each listings as listing (listing.id)}
					<li class="bg-stay-item">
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
</HubPage>

{#if signedIn}
	<PmsImportOverlay
		bind:open={importing}
		start={signedIn.provider}
		pass={signedIn.pass}
		onimported={notePmsImport}
	/>
{/if}

<style>
	.tools {
		display: flex;
	}
	.places {
		--stay-column: clamp(180px, 44vw, 220px);
	}
</style>
