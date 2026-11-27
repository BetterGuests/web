<script lang="ts">
	import { resolve } from '$app/paths';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import { deleteListing } from '#lib/api/listings.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import CreateCard from '#lib/components/CreateCard.svelte';
	import SelectionControls from '#lib/components/SelectionControls.svelte';
	import SelectMark from '#lib/components/SelectMark.svelte';
	import ManagedPlaceCard from '#lib/components/ManagedPlaceCard.svelte';
	import {
		forgetHostListing,
		rememberHostListing,
		type HostListing
	} from '#lib/stays/hostListings.ts';
	import { DELETE_WARNING, removeEach } from '#lib/stays/listingRemoval.ts';
	import { toggleAll, toggleOne } from '#lib/ui/selection.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	interface Props {
		listings: readonly HostListing[];
	}

	let { listings }: Props = $props();

	const ctx = useClerkContext();

	let removed = $state<string[]>([]);
	let selecting = $state(false);
	let selected = $state<string[]>([]);
	let doomed = $state<string[]>([]);
	let confirming = $state(false);
	let deleting = $state(false);
	let failure = $state('');

	const shown = $derived(listings.filter((listing) => !removed.includes(listing.id)));
	const ids = $derived(shown.map((listing) => listing.id));
	const doomedTitle = $derived(doomed.length === 1 ? 'Delete listing' : 'Delete listings');

	function ask(targets: string[]) {
		doomed = targets;
		failure = '';
		confirming = true;
	}

	function toggleSelecting() {
		selecting = !selecting;
		selected = [];
	}

	function drop(listingId: string) {
		const userId = ctx.auth.userId;
		if (userId) forgetHostListing(userId, listingId);
		removed = [...removed, listingId];
		selected = selected.filter((entry) => entry !== listingId);
	}

	function restore(dropped: readonly HostListing[]) {
		const userId = ctx.auth.userId;
		if (userId) for (const listing of [...dropped].reverse()) rememberHostListing(userId, listing);
		const ids = new Set(dropped.map((listing) => listing.id));
		removed = removed.filter((listingId) => !ids.has(listingId));
	}

	function removeFromDevice() {
		const count = doomed.length;
		const dropped = listings.filter((listing) => doomed.includes(listing.id));
		for (const listingId of doomed) drop(listingId);
		showToast(count === 1 ? 'Removed from this device' : `${count} removed from this device`, {
			tone: 'info',
			undo: () => {
				restore(dropped);
			}
		});
		doomed = [];
		failure = '';
		confirming = false;
		selecting = false;
	}

	async function destroy() {
		if (deleting) return;
		deleting = true;
		failure = '';
		const { gone, kept, reason } = await removeEach(doomed, deleteListing, failureOf);
		for (const listingId of gone) drop(listingId);
		const count = gone.length;
		deleting = false;
		doomed = kept;
		if (count)
			showToast(count === 1 ? 'Listing deleted' : `${count} listings deleted`, { tone: 'info' });
		if (kept.length) {
			failure = `${kept.length === 1 ? 'One listing was' : `${kept.length} listings were`} not deleted. ${reason}`;
			return;
		}
		confirming = false;
		selecting = false;
	}
</script>

<section class="section" aria-labelledby="host-listings-title">
	<header class="head">
		<h2 id="host-listings-title" class="title">Your places</h2>
		<div class="tools">
			{#if shown.length}
				<SelectionControls
					active={selecting}
					count={selected.length}
					total={shown.length}
					ontoggle={toggleSelecting}
					onall={() => (selected = toggleAll(selected, ids))}
					ondelete={() => {
						ask([...selected]);
					}}
				/>
			{/if}
		</div>
	</header>
	<ul class="places">
		{#each shown as listing (listing.id)}
			<li class="card">
				<ManagedPlaceCard
					{listing}
					menu={!selecting}
					ondelete={() => {
						ask([listing.id]);
					}}
				/>
				{#if selecting}
					<SelectMark
						label={listing.title}
						selected={selected.includes(listing.id)}
						onclick={() => (selected = toggleOne(selected, listing.id))}
					/>
				{/if}
			</li>
		{/each}
		<li>
			<CreateCard label="Create listing" href={resolve('/hosting/new')} />
		</li>
	</ul>
</section>

<ConfirmDelete
	bind:open={confirming}
	title={doomedTitle}
	message={DELETE_WARNING}
	busy={deleting}
	error={failure}
	onconfirm={destroy}
	fallbackLabel="Remove from this device only"
	onfallback={removeFromDevice}
/>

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
		align-items: center;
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
	.head {
		flex-wrap: wrap;
	}
	.tools {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.card {
		position: relative;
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
