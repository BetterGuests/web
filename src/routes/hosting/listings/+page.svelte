<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { onMount, tick, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { getHostBilling } from '#lib/api/hostBilling.ts';
	import { isCardRefusal, needsNewCard } from '#lib/billing/card.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { Button } from '#lib/brand/index.ts';
	import AddPlaceCard from '#lib/components/AddPlaceCard.svelte';
	import ListingEditSheet from '#lib/components/ListingEditSheet.svelte';
	import ListingRemoval from '#lib/components/ListingRemoval.svelte';
	import PublishPlaces from '#lib/components/PublishPlaces.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import SelectableListingCard from '#lib/components/SelectableListingCard.svelte';
	import SelectionControls from '#lib/components/SelectionControls.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import { dustAway } from '#lib/ui/dustAway.ts';
	import type { AskToDelete, HostListing } from '#lib/stays/hostListings.ts';
	import { hideListings, withoutHidden } from '#lib/stays/hiddenListings.ts';
	import { followPhotoCopying, photoCopying } from '#lib/stays/photoCopying.svelte.ts';
	import {
		draftsToPublish,
		publishSummary,
		type Publisher,
		type PublishResult
	} from '#lib/stays/publishDrafts.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { toggleAll, toggleOne } from '#lib/ui/selection.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';
	import HostListingsSkeleton from '#lib/components/skeletons/HostListingsSkeleton.svelte';

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let failure = $state<unknown>(null);
	let listings = $state<HostListing[]>([]);
	let selecting = $state(false);
	let selected = $state<string[]>([]);
	let row = $state<HTMLElement>();
	let publishing = $state(false);
	let publisher = $state<Publisher>();
	let editing = $state<HostListing>();
	let editOpen = $state(false);

	const shown = $derived(withoutHidden(listings));
	const ids = $derived(shown.map((listing) => listing.id));
	const chosen = $derived(shown.filter((listing) => selected.includes(listing.id)));

	const drafts = $derived(draftsToPublish(shown, photoCopying.copies));

	async function publishAll() {
		if (publishing) return;
		publishing = true;
		try {
			if (needsNewCard(await getHostBilling())) {
				await goto(resolve('/onboarding/step-4-card'));
				return;
			}
			await publisher?.publish(drafts);
		} catch (error) {
			showToast(failureOf(error).message || 'That did not go through. Try again.');
		} finally {
			publishing = false;
		}
	}

	async function finished({ published, failures }: PublishResult) {
		listings = listings.map((listing) =>
			published.includes(listing.id) ? { ...listing, published: true } : listing
		);
		const agePath = failures
			.map(({ error }) => ageConfirmationPath(error, '/hosting/listings'))
			.find(Boolean);
		if (agePath) {
			await goto(resolve(agePath));
			return;
		}
		if (failures.some(({ error }) => isCardRefusal(error))) {
			await goto(resolve('/onboarding/step-4-card'));
			return;
		}
		if (published.length === 0 && failures.length === 0) return;
		const reasons = failures.map(({ error }) => failureOf(error).message);
		showToast(publishSummary(published.length, reasons));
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

	function toggleSelecting() {
		selecting = !selecting;
		selected = [];
	}

	async function drop(gone: readonly string[]) {
		const commit = async () => {
			selected = selected.filter((entry) => !gone.includes(entry));
			hideListings(gone);
			await tick();
		};
		const cards = [...(row?.querySelectorAll<HTMLElement>('[data-listing-id]') ?? [])].filter(
			(card) => gone.includes(card.dataset.listingId ?? '')
		);
		if (row && cards.length) await dustAway(cards, row, commit);
		else await commit();
	}

	async function refreshPublished() {
		const live = await listHostListings().catch(() => []);
		const liveIds = live.filter((listing) => listing.published).map((listing) => listing.id);
		listings = listings.map((listing) =>
			liveIds.includes(listing.id) ? { ...listing, published: true } : listing
		);
	}

	const settledCopies = $derived(photoCopying.copies.filter((copy) => copy.done).length);

	$effect(() => {
		if (settledCopies > 0) void untrack(refreshPublished);
	});

	onMount(() => {
		void load();
		return followPhotoCopying();
	});
</script>

<ListingRemoval ondeleted={drop} onfinished={() => (selecting = false)}>
	{#snippet children(ask: AskToDelete)}
		{#snippet actions()}
			{#if shown.length}
				<div class="actions">
					<SelectionControls
						active={selecting}
						count={chosen.length}
						total={shown.length}
						ontoggle={toggleSelecting}
						onall={() => (selected = toggleAll(selected, ids))}
						ondelete={() => {
							ask(chosen);
						}}
					/>
					{#if !selecting}
						<Button variant="secondary" size="sm" href={resolve('/hosting/sync')}>
							Update from Hospitable
						</Button>
						{#if drafts.length}
							<Button size="sm" loading={publishing} onclick={publishAll}>
								{drafts.length === 1 ? 'Publish 1 draft' : `Publish ${drafts.length} drafts`}
							</Button>
						{/if}
					{/if}
				</div>
			{/if}
		{/snippet}
		<PageShell title="Your listings" {actions}>
			{#if phase === 'loading'}
				<HostListingsSkeleton />
			{:else if phase === 'error'}
				<ProblemScreen error={failure} onretry={load} />
			{:else}
				<ul class="bg-stay-list places" use:dragScroll bind:this={row}>
					{#each shown as listing (listing.id)}
						<li class="bg-stay-item" data-listing-id={listing.id}>
							<SelectableListingCard
								{listing}
								{selecting}
								selected={selected.includes(listing.id)}
								ontoggle={() => (selected = toggleOne(selected, listing.id))}
								onedit={() => {
									editing = listing;
									editOpen = true;
								}}
								ondelete={() => {
									ask([listing]);
								}}
							/>
						</li>
					{/each}
					<li class="bg-stay-item">
						<AddPlaceCard />
					</li>
				</ul>
			{/if}
		</PageShell>
	{/snippet}
</ListingRemoval>

{#if editing}
	{@const { id } = editing}
	<ListingEditSheet
		bind:open={editOpen}
		listing={editing}
		onsaved={(title: string) => {
			listings = listings.map((entry) => (entry.id === id ? { ...entry, title } : entry));
		}}
	/>
{/if}

<PublishPlaces bind:this={publisher} onresult={finished} />

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.places {
		--stay-column: clamp(180px, 44vw, 220px);
	}
</style>
