<script lang="ts">
	import '#lib/brand/components/stay-row.css';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import { deleteListing } from '#lib/api/listings.ts';
	import CardMenu from '#lib/components/CardMenu.svelte';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import CreateCard from '#lib/components/CreateCard.svelte';
	import SelectionControls from '#lib/components/SelectionControls.svelte';
	import SelectMark from '#lib/components/SelectMark.svelte';
	import HostPlaceCard from '#lib/components/HostPlaceCard.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import RowArrows from '#lib/brand/components/RowArrows.svelte';
	import {
		forgetHostListing,
		rememberHostListing,
		type HostListing
	} from '#lib/stays/hostListings.ts';
	import { alreadyGone, refusalReason } from '#lib/stays/listingRemoval.ts';
	import { toggleAll, toggleOne } from '#lib/ui/selection.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	interface Props {
		listings: readonly HostListing[];
	}

	let { listings }: Props = $props();

	const ctx = useClerkContext();

	let section = $state<HTMLElement>();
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

	function edit(listingId: string) {
		void goto(resolve('/hosting/listings/[listingId]/photos', { listingId }));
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
		const kept: string[] = [];
		let reason = '';
		let count = 0;
		for (const listingId of doomed) {
			try {
				await deleteListing(listingId);
				drop(listingId);
				count += 1;
			} catch (error) {
				const refused = failureOf(error);
				if (alreadyGone(refused)) {
					drop(listingId);
					count += 1;
					continue;
				}
				kept.push(listingId);
				reason = refusalReason(refused);
			}
		}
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

<section class="section" aria-labelledby="host-listings-title" bind:this={section}>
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
			<RowArrows scope={section} />
		</div>
	</header>
	<ul class="bg-stay-list bleed places" use:dragScroll>
		{#each shown as listing (listing.id)}
			<li class="bg-stay-item card">
				<HostPlaceCard {listing} />
				{#if selecting}
					<SelectMark
						label={listing.title}
						selected={selected.includes(listing.id)}
						onclick={() => (selected = toggleOne(selected, listing.id))}
					/>
				{:else}
					<div class="menu-spot">
						<CardMenu
							label={listing.title}
							editLabel="Edit"
							onedit={() => {
								edit(listing.id);
							}}
							ondelete={() => {
								ask([listing.id]);
							}}
						/>
					</div>
				{/if}
			</li>
		{/each}
		<li class="bg-stay-item">
			<CreateCard label="Create listing" href={resolve('/hosting/new')} />
		</li>
	</ul>
</section>

<ConfirmDelete
	bind:open={confirming}
	title={doomedTitle}
	message="This cannot be undone. Photos and ownership documents are deleted too. Only drafts with no bookings can be deleted."
	busy={deleting}
	error={failure}
	onconfirm={destroy}
	fallbackLabel="Remove from this device only"
	onfallback={removeFromDevice}
/>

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
	}
	.menu-spot {
		position: absolute;
		top: 10px;
		right: 10px;
	}
	.places {
		--stay-column: clamp(180px, 44vw, 220px);
	}
	@media (hover: hover) {
		.menu-spot {
			opacity: 0;
			transition: opacity var(--bg-hover-time) var(--bg-hover-ease);
		}
		.card:hover .menu-spot,
		.menu-spot:focus-within,
		.menu-spot:has(:global([aria-expanded='true'])) {
			opacity: 1;
		}
	}
</style>
