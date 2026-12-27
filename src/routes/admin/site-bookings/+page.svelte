<script lang="ts">
	import { onMount } from 'svelte';
	import { formatMoney, formatRange } from '#lib/api/bookings.ts';
	import { listFeeDisputes, settleFeeDispute } from '#lib/api/siteBookings.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import ProofList from '#lib/components/ProofList.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import { proofLines, type FeeDispute } from '#lib/stays/siteBookings.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let disputes = $state<FeeDispute[]>([]);
	let busyId = $state('');

	const money = (cents: number | undefined) =>
		cents === undefined ? 'Not known' : formatMoney(cents, 'usd');

	async function load() {
		phase = 'loading';
		try {
			disputes = await listFeeDisputes();
			phase = 'ready';
		} catch {
			phase = 'error';
		}
	}

	async function settle(dispute: FeeDispute, refund: boolean) {
		if (busyId) return;
		busyId = dispute.id;
		try {
			await settleFeeDispute(dispute.id, refund);
			disputes = disputes.filter(({ id }) => id !== dispute.id);
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busyId = '';
		}
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Fee disputes" area="Admin" tabs={ADMIN_TABS}>
	{#if phase === 'loading'}
		<div aria-busy="true" aria-label="Loading disputes">
			<Skeleton height="220px" radius="var(--bg-radius-card)" />
		</div>
	{:else if phase === 'error'}
		<ProfileEmpty
			image="/icons/scales.webp"
			title="We could not load the disputes"
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if disputes.length === 0}
		<ProfileEmpty image="/icons/scales.webp" title="No fee disputes" />
	{:else}
		<p>These hosts say a booking on their own site did not come from us.</p>
		<ul>
			{#each disputes as dispute (dispute.id)}
				<li>
					<div>
						<strong>{dispute.listingTitle}</strong>
						<p>{formatRange(dispute.startsOn, dispute.endsOn)}</p>
					</div>
					<blockquote>{dispute.reason}</blockquote>
					<ProofList
						lines={[
							{ label: 'Our fee', value: money(dispute.feeCents) },
							{ label: 'Stay price', value: money(dispute.totalCents) },
							...proofLines(dispute)
						]}
					/>
					{#if dispute.own}
						<p>This is your place, so another admin must decide.</p>
					{:else}
						<div class="actions">
							<Button
								variant="secondary"
								size="sm"
								loading={busyId === dispute.id}
								disabled={busyId !== ''}
								onclick={() => settle(dispute, true)}>Give the fee back</Button
							>
							<Button
								variant="secondary"
								size="sm"
								disabled={busyId !== ''}
								onclick={() => settle(dispute, false)}>Keep the fee</Button
							>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</DashboardPage>

<style>
	p {
		margin: 0;
		color: var(--bg-ink-2);
	}
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr));
		gap: 16px;
		margin: 20px 0 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
		padding: 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		overflow-wrap: anywhere;
	}
	blockquote {
		margin: 0;
		padding: 12px 16px;
		border-radius: 12px;
		background: var(--bg-sunken);
		white-space: pre-wrap;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: auto;
	}
</style>
