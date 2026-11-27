<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { listAdminListings, pauseListing, unpauseListing } from '#lib/api/cancellations.ts';
	import { Button, Skeleton, TextField } from '#lib/brand/index.ts';
	import BanDialog from '#lib/components/BanDialog.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import type { AdminListing } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	const OTHER_REASON = 'Something else';
	const PAUSE_REASONS = [
		'Too many host cancellations',
		'Listing does not match the property',
		'Guest safety concern',
		'Ownership or ID check problem',
		'Host asked us to take it down',
		OTHER_REASON
	];
	const PAUSE_REASON_OPTIONS = PAUSE_REASONS.map((option) => ({ value: option, label: option }));
	const SKELETON_ROWS = 6;

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let listings = $state<AdminListing[]>([]);
	let pausing = $state<AdminListing | null>(null);
	let confirmOpen = $state(false);
	let pickedReason = $state('');
	let otherReason = $state('');
	let busy = $state(false);
	let banning = $state<{ accountId: string; name: string } | null>(null);

	const reason = $derived(pickedReason === OTHER_REASON ? otherReason.trim() : pickedReason);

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
		pickedReason = '';
		otherReason = '';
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
		<div class="bg-state-fill frame" aria-busy="true" aria-label="Loading listings">
			{#each { length: SKELETON_ROWS }, index (index)}
				<div class="skeleton-row">
					<Skeleton width="72px" height="54px" radius="8px" />
					<div class="skeleton-names">
						<Skeleton width="min(240px, 60%)" height="16px" />
						<Skeleton width="110px" height="13px" />
					</div>
					<div class="skeleton-host"><Skeleton width="150px" height="14px" /></div>
					<Skeleton width="110px" height="24px" radius="var(--bg-radius-pill)" />
					<Skeleton width="68px" height="34px" radius="var(--bg-radius-pill)" />
				</div>
			{/each}
		</div>
	{:else if phase === 'error'}
		<ProfileEmpty
			image="/icons/guests.png"
			title="We could not load the listings"
			message="This page is only for the Better Guests team."
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if listings.length === 0}
		<ProfileEmpty
			image="/icons/oak-leaf.png"
			title="No listings yet"
			message="Published listings show up here."
		/>
	{:else}
		<div class="frame">
			<table>
				<thead>
					<tr>
						<th scope="col">Listing</th>
						<th scope="col">Host</th>
						<th scope="col" class="number">Host cancellations, 12 months</th>
						<th scope="col">Status</th>
						<th scope="col"><span class="visually-hidden">Action</span></th>
					</tr>
				</thead>
				<tbody>
					{#each listings as listing (listing.listingId)}
						<tr class:paused={listing.paused}>
							<td>
								<div class="listing">
									{#if listing.coverPhotoUrl}
										<img src={listing.coverPhotoUrl} alt="" loading="lazy" />
									{:else}
										<span class="photo-missing"></span>
									{/if}
									<span class="names">
										{#if listing.takenDown}
											<span class="open">{listing.title}</span>
										{:else}
											<a class="open" href={resolve('/stays/[id]', { id: listing.listingId })}
												>{listing.title}</a
											>
										{/if}
										<span class="meta">{listing.city}</span>
									</span>
								</div>
							</td>
							<td class="meta">{listing.hostName}</td>
							<td class="number" class:warn={listing.hostCancellations > 0}>
								{listing.hostCancellations}
							</td>
							<td>
								{#if listing.paused}
									<span class="status off">{listing.takenDown ? 'Taken down' : 'Paused'}</span>
									<span class="reason">{listing.reason}</span>
								{:else}
									<span class="status on">Taking bookings</span>
								{/if}
							</td>
							<td class="action">
								<Button
									size="sm"
									variant="ghost"
									onclick={() => {
										banning = { accountId: listing.hostId, name: listing.hostName };
									}}
								>
									Ban host
								</Button>
								{#if listing.paused}
									<Button
										size="sm"
										variant="secondary"
										disabled={busy}
										onclick={() => {
											unpause(listing.listingId);
										}}
									>
										{listing.takenDown ? 'Restore' : 'Unpause'}
									</Button>
								{/if}
								{#if !listing.takenDown}
									<Button
										size="sm"
										variant="danger"
										onclick={() => {
											askToPause(listing);
										}}
									>
										Take down
									</Button>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</DashboardPage>

<BanDialog
	person={banning}
	onclose={() => (banning = null)}
	onbanned={() => {
		void load();
	}}
/>

<Modal bind:open={confirmOpen} title="Take down this listing?" narrow>
	<form
		onsubmit={(event) => {
			event.preventDefault();
			const target = pausing;
			if (target && reason)
				void change(() => pauseListing(target.listingId, reason), 'Listing taken down.');
		}}
	>
		<p>
			{pausing?.title} will leave search and its page, and stop taking new bookings and approvals. Current
			bookings stay. The host is told your reason.
		</p>
		<div class="field">
			<span>Reason</span>
			<Dropdown
				options={PAUSE_REASON_OPTIONS}
				bind:value={pickedReason}
				label="Reason"
				placeholder="Choose a reason"
			/>
		</div>
		{#if pickedReason === OTHER_REASON}
			<TextField label="Tell the host why" bind:value={otherReason} maxlength={200} required />
		{/if}
		<Button type="submit" variant="danger" fullWidth loading={busy} disabled={!reason}>
			Take down listing
		</Button>
	</form>
</Modal>

<style>
	.frame {
		min-width: 0;
		overflow-x: auto;
		border-radius: 16px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.skeleton-row {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.skeleton-row:last-child {
		border-bottom: 0;
	}
	.skeleton-names {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}
	.skeleton-host {
		flex: 0 1 30%;
	}
	tbody tr {
		position: relative;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	tbody tr:hover {
		background: var(--bg-sunken);
	}
	tbody tr:has(.open:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.open::after {
		position: absolute;
		inset: 0;
		content: '';
	}
	.open:focus-visible {
		outline: none;
	}
	.action :global(.bg-button) {
		position: relative;
		z-index: 1;
	}
	table {
		width: 100%;
		min-width: 760px;
		border-collapse: collapse;
		font-size: 15px;
	}
	th {
		padding: 14px 16px;
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 500;
		text-align: left;
		white-space: nowrap;
		border-bottom: 1px solid var(--bg-hairline);
	}
	td {
		padding: 12px 16px;
		vertical-align: middle;
		border-bottom: 1px solid var(--bg-hairline);
	}
	tbody tr:last-child td {
		border-bottom: 0;
	}
	tr.paused {
		background: color-mix(in srgb, var(--bg-sunken) 60%, transparent);
	}
	.listing {
		display: flex;
		align-items: center;
		gap: 14px;
		min-width: 0;
	}
	img,
	.photo-missing {
		flex: none;
		width: 72px;
		height: 54px;
		border-radius: 10px;
		object-fit: cover;
		background: var(--bg-sunken);
	}
	.names {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.open {
		color: inherit;
		font-weight: 600;
		text-decoration: none;
		text-wrap: pretty;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.meta {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.number {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.warn {
		color: var(--bg-error);
		font-weight: 600;
	}
	.status {
		display: inline-block;
		padding: 3px 10px;
		border-radius: var(--bg-radius-pill);
		font-size: 13px;
		font-weight: 500;
		white-space: nowrap;
	}
	.status.on {
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
	}
	.status.off {
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
	}
	.reason {
		display: block;
		max-width: 260px;
		margin-top: 4px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.action {
		text-align: right;
		white-space: nowrap;
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
</style>
