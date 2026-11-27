<script lang="ts">
	import { onMount } from 'svelte';
	import {
		listBlockedPayouts,
		retryBlockedPayout,
		type BlockedPayout
	} from '#lib/api/blockedPayouts.ts';
	import { formatDay, formatMoney } from '#lib/api/bookings.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let payouts = $state<BlockedPayout[]>([]);
	let retrying = $state('');

	async function load() {
		phase = 'loading';
		try {
			payouts = await listBlockedPayouts();
			phase = 'ready';
		} catch {
			phase = 'error';
		}
	}

	async function retry(bookingId: string) {
		if (retrying) return;
		retrying = bookingId;
		try {
			await retryBlockedPayout(bookingId);
			showToast('Queued. The next payout run checks it again.', { tone: 'info' });
			payouts = await listBlockedPayouts();
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			retrying = '';
		}
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Blocked payouts" area="Admin" tabs={ADMIN_TABS}>
	{#if phase === 'loading'}
		<div class="bg-state-fill payout-loading" aria-busy="true" aria-label="Loading payouts">
			<Skeleton width="60%" height="22px" radius="6px" />
			<Skeleton width="90%" height="14px" radius="6px" />
			<Skeleton width="160px" height="44px" radius="var(--bg-radius-pill)" />
		</div>
	{:else if phase === 'error'}
		<ProfileEmpty
			image="/icons/guests.png"
			title="We could not load the payouts"
			message="This page is only for the Better Guests team."
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if payouts.length === 0}
		<ProfileEmpty
			image="/icons/oak-leaf.png"
			title="No blocked payouts"
			message="Payouts that need a person show up here."
		/>
	{:else}
		<ul class="row">
			{#each payouts as payout (payout.bookingId)}
				<li class="card">
					<h2>{payout.listingTitle}</h2>
					<p class="meta">{payout.hostName} · checked out {formatDay(payout.endsOn)}</p>
					<p class="reason">Blocked because {payout.reason}.</p>
					<p class="meta">
						Host payout {formatMoney(payout.payoutCents, payout.currency)} · guest cash back
						{formatMoney(payout.cashbackCents, payout.currency)}
					</p>
					<div class="foot">
						{#if payout.canRetry}
							<Button
								size="md"
								variant="secondary"
								loading={retrying === payout.bookingId}
								disabled={retrying !== ''}
								onclick={() => {
									void retry(payout.bookingId);
								}}
							>
								Try again
							</Button>
						{:else}
							<p class="meta">This is your booking. Someone else on the team has to retry it.</p>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</DashboardPage>

<style>
	.row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(420px, 88vw);
		gap: 14px;
		margin: 0;
		padding: 4px 2px 12px;
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
		scroll-snap-type: x proximity;
	}
	.row::-webkit-scrollbar {
		display: none;
	}
	.card,
	.payout-loading {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
		padding: 20px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.card {
		scroll-snap-align: start;
	}
	.payout-loading {
		max-width: 600px;
	}
	h2 {
		margin: 0;
		font-size: 19px;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.reason {
		margin: 0;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	.foot {
		margin-top: auto;
	}
</style>
