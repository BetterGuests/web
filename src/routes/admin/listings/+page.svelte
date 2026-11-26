<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { listAdminListings, pauseListing, unpauseListing } from '#lib/api/cancellations.ts';
	import { Button, Skeleton, TextField } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import type { AdminListing } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let listings = $state<AdminListing[]>([]);
	let pausing = $state<AdminListing | null>(null);
	let confirmOpen = $state(false);
	let reason = $state('');
	let busy = $state(false);

	const groups = $derived(
		[
			{ title: 'Paused', items: listings.filter((listing) => listing.paused) },
			{ title: 'Taking bookings', items: listings.filter((listing) => !listing.paused) }
		].filter((group) => group.items.length > 0)
	);

	async function load() {
		phase = 'loading';
		try {
			listings = await listAdminListings();
			phase = 'ready';
		} catch {
			phase = 'error';
		}
	}

	function askToPause(listing: AdminListing) {
		pausing = listing;
		reason = '';
		confirmOpen = true;
	}

	async function change(action: () => Promise<void>, done: string) {
		if (busy) return;
		busy = true;
		try {
			await action();
			confirmOpen = false;
			showToast(done, { tone: 'info' });
			listings = await listAdminListings();
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busy = false;
		}
	}

	function unpause(listingId: string) {
		void change(() => unpauseListing(listingId), 'Listing is live again.');
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Listings" area="Admin" tabs={ADMIN_TABS}>
	{#if phase === 'loading'}
		<div aria-busy="true"><Skeleton height="180px" radius="22px" /></div>
	{:else if phase === 'error'}
		<ProfileEmpty
			image="/icons/guests.png"
			title="We could not load the listings"
			message="This page is only for the Better Guests team."
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if groups.length === 0}
		<ProfileEmpty
			image="/icons/oak-leaf.png"
			title="No listings yet"
			message="Published listings show up here."
		/>
	{:else}
		{#each groups as group (group.title)}
			<section aria-label={group.title}>
				<h2>{group.title}</h2>
				<ul>
					{#each group.items as listing (listing.listingId)}
						<li>
							<a href={resolve('/stays/[id]', { id: listing.listingId })}>{listing.title}</a>
							<span class="meta">{listing.hostName} · {listing.city}</span>
							<span class="meta">
								Host cancellations in 12 months: {listing.hostCancellations}
							</span>
							{#if listing.paused}
								<span>{listing.reason}</span>
								<Button
									size="md"
									variant="secondary"
									disabled={busy}
									onclick={() => {
										unpause(listing.listingId);
									}}
								>
									Unpause
								</Button>
							{:else}
								<Button
									size="md"
									variant="danger"
									onclick={() => {
										askToPause(listing);
									}}
								>
									Pause
								</Button>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	{/if}
</DashboardPage>

<Modal bind:open={confirmOpen} title="Pause this listing?" narrow>
	<form
		onsubmit={(event) => {
			event.preventDefault();
			const target = pausing;
			if (target) void change(() => pauseListing(target.listingId, reason), 'Listing paused.');
		}}
	>
		<p>
			{pausing?.title} will stop taking new bookings. Current bookings stay. The host is told your reason.
		</p>
		<TextField label="Reason" bind:value={reason} maxlength={200} required />
		<Button type="submit" variant="danger" fullWidth loading={busy} disabled={!reason.trim()}>
			Pause listing
		</Button>
	</form>
</Modal>

<style>
	section {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-size: 19px;
		font-weight: 500;
	}
	ul {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(300px, 82vw);
		justify-content: start;
		gap: 14px;
		margin: 0;
		padding: 4px 2px 12px;
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
		scroll-snap-type: x proximity;
	}
	li {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 18px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		scroll-snap-align: start;
		overflow-wrap: anywhere;
	}
	a {
		color: inherit;
		font-size: 18px;
		font-weight: 600;
	}
	.meta {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
</style>
