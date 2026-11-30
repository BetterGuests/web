<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import '#lib/brand/components/stay-row.css';
	import { onMount, untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import CreateCard from '#lib/components/CreateCard.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ListingRemoval from '#lib/components/ListingRemoval.svelte';
	import PmsImportOverlay from '#lib/components/PmsImportOverlay.svelte';
	import PmsPrompt from '#lib/components/PmsPrompt.svelte';
	import SelectableListingCard from '#lib/components/SelectableListingCard.svelte';
	import SelectionControls from '#lib/components/SelectionControls.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import type { AskToDelete, HostListing } from '#lib/stays/hostListings.ts';
	import { takePmsPass } from '#lib/stays/pmsHandoff.ts';
	import { notePmsImport, pmsImports } from '#lib/stays/pmsImports.svelte.ts';
	import { toggleAll, toggleOne } from '#lib/ui/selection.ts';

	type Phase = 'loading' | 'ready' | 'error';

	let phase = $state<Phase>('loading');
	let listings = $state<HostListing[]>([]);

	let failure = $state<unknown>(null);

	const signedIn = takePmsPass();
	let importing = $state(signedIn !== null);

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
		listings = listings.filter((listing) => !gone.includes(listing.id));
	}

	async function refreshQuietly() {
		try {
			listings = await listHostListings();
		} catch {
			return;
		}
	}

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

	onMount(() => {
		void load();
	});

	const importsAtMount = untrack(() => pmsImports.count);

	$effect(() => {
		if (pmsImports.count > importsAtMount) untrack(() => void refreshQuietly());
	});
</script>

<DashboardPage title="Listings">
	{#if phase === 'loading'}
		<div class="bg-state-fill" aria-busy="true"><Skeleton height="220px" radius="22px" /></div>
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else}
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
	{/if}
</DashboardPage>

{#if signedIn}
	<PmsImportOverlay
		bind:open={importing}
		start={signedIn.provider}
		pass={signedIn.pass}
		onimported={notePmsImport}
	/>
{/if}

<style>
	.places {
		--stay-column: clamp(180px, 44vw, 220px);
	}
</style>
