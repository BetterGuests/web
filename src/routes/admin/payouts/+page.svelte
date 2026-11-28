<script lang="ts">
	import { onMount } from 'svelte';
	import { disputeStatusLabel, reversalNote, type PaymentDispute } from '#lib/admin/disputes.ts';
	import {
		listBlockedPayouts,
		listFailedRefunds,
		listPaymentDisputes,
		resolveFailedRefund,
		retryBlockedPayout,
		reversePayout,
		type BlockedPayout,
		type FailedRefund
	} from '#lib/api/blockedPayouts.ts';
	import { formatDay, formatMoney } from '#lib/api/bookings.ts';
	import { Button, Skeleton, TextField } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let payouts = $state<BlockedPayout[]>([]);
	let retrying = $state('');
	let disputes = $state<PaymentDispute[]>([]);
	let reversing = $state<PaymentDispute | null>(null);
	let confirmOpen = $state(false);
	let busy = $state(false);
	let refunds = $state<FailedRefund[]>([]);
	let notes = $state<Record<string, string | undefined>>({});
	let resolving = $state('');

	const confirmMessage = $derived(
		reversing
			? `${formatMoney(reversing.reversibleCents, reversing.currency)} moves from ${reversing.hostName}'s Stripe account back to Better Guests. This cannot be undone here.`
			: ''
	);

	function askToReverse(dispute: PaymentDispute) {
		reversing = dispute;
		confirmOpen = true;
	}

	async function reverse() {
		const target = reversing;
		if (!target || busy) return;
		busy = true;
		try {
			await reversePayout(target.id);
			confirmOpen = false;
			showToast('Payout taken back.', { tone: 'info' });
			disputes = await listPaymentDisputes();
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busy = false;
		}
	}

	async function load() {
		phase = 'loading';
		try {
			[payouts, disputes, refunds] = await Promise.all([
				listBlockedPayouts(),
				listPaymentDisputes(),
				listFailedRefunds()
			]);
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

	function setNote(refundId: string, value: string) {
		notes[refundId] = value;
	}

	async function markSent(refundId: string) {
		const note = notes[refundId]?.trim() ?? '';
		if (resolving) return;
		if (!note) {
			showToast('Say how the money was sent first.');
			return;
		}
		resolving = refundId;
		try {
			await resolveFailedRefund(refundId, note);
			showToast('Refund marked as sent.', { tone: 'info' });
			refunds = await listFailedRefunds();
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			resolving = '';
		}
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Payouts" area="Admin" tabs={ADMIN_TABS}>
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
	{:else if payouts.length === 0 && disputes.length === 0 && refunds.length === 0}
		<ProfileEmpty
			image="/icons/oak-leaf.png"
			title="No payouts need you"
			message="Failed refunds, disputed payments and blocked payouts show up here."
		/>
	{:else}
		{#if refunds.length > 0}
			<h2>Failed refunds</h2>
			<ul class="row">
				{#each refunds as refund (refund.id)}
					<li class="card">
						<h3>{refund.listingTitle}</h3>
						<p class="meta">
							{refund.guestName} · failed {formatDay(refund.failedAt.slice(0, 10))}
						</p>
						<p class="reason">
							{formatMoney(refund.amountCents, refund.currency)} did not reach the guest. Send it another
							way, then record how.
						</p>
						<p class="meta">Stripe refund {refund.id}</p>
						<div class="foot">
							{#if refund.canResolve}
								<form
									onsubmit={(event) => {
										event.preventDefault();
										void markSent(refund.id);
									}}
								>
									<TextField
										label="How was it sent?"
										maxlength={500}
										bind:value={
											() => notes[refund.id] ?? '',
											(value: string) => {
												setNote(refund.id, value);
											}
										}
										required
									/>
									<Button
										type="submit"
										size="md"
										variant="secondary"
										loading={resolving === refund.id}
										disabled={resolving !== ''}
									>
										Mark as sent
									</Button>
								</form>
							{:else}
								<p class="meta">This is your booking. Someone else on the team has to record it.</p>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{/if}
		{#if disputes.length > 0}
			<h2>Disputed payments</h2>
			<ul class="row">
				{#each disputes as dispute (dispute.id)}
					<li class="card">
						<h3>{dispute.listingTitle}</h3>
						<p class="meta">{dispute.hostName} · {disputeStatusLabel(dispute.status)}</p>
						<p class="reason">
							{formatMoney(dispute.amountCents, dispute.currency)} disputed{dispute.reason
								? ` as ${dispute.reason.replaceAll('_', ' ')}`
								: ''}.
						</p>
						<p class="meta">
							{reversalNote(dispute, (cents) => formatMoney(cents, dispute.currency))}
						</p>
						{#if dispute.canReverse}
							<div class="foot">
								<Button
									size="md"
									variant="danger"
									onclick={() => {
										askToReverse(dispute);
									}}
								>
									Take back payout
								</Button>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
		{#if payouts.length > 0}
			<h2>Blocked payouts</h2>
		{/if}
		<ul class="row">
			{#each payouts as payout (payout.bookingId)}
				<li class="card">
					<h3>{payout.listingTitle}</h3>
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

<ConfirmDelete
	bind:open={confirmOpen}
	title="Take back this payout?"
	message={confirmMessage}
	confirmLabel="Take back payout"
	busyLabel="Working…"
	{busy}
	onconfirm={reverse}
/>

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
		margin: 8px 2px;
		font-size: 21px;
		font-weight: 600;
	}
	h3 {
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
	form {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
	}
	form :global(label) {
		align-self: stretch;
	}
</style>
