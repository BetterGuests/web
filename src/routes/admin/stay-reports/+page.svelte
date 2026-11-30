<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { DEMO_STAY_REPORTS, isDemo } from '#lib/admin/demo.ts';
	import { decideReport, listStayReports } from '#lib/api/cancellations.ts';
	import { formatMoney } from '#lib/api/bookings.ts';
	import { Button, Skeleton, TextField } from '#lib/brand/index.ts';
	import Segmented from '#lib/brand/components/Segmented.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import { refundCentsFrom } from '#lib/trips/cancellation.ts';
	import type { TeamStayReport } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	const VIEWS = [
		{ value: 'open', label: 'Open' },
		{ value: 'resolved', label: 'Resolved' }
	];
	const SKELETON_ROWS = 5;

	let view = $state('open');
	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let reports = $state<TeamStayReport[]>([]);
	let selected = $state<TeamStayReport | null>(null);
	let detailOpen = $state(false);
	let refund = $state('');
	let note = $state('');
	let busy = $state(false);
	let latestLoad = 0;
	const demo = isDemo(page.url);

	async function fetchReports(status: 'open' | 'resolved'): Promise<TeamStayReport[]> {
		if (!demo) return listStayReports(status);
		return status === 'open' ? [...DEMO_STAY_REPORTS] : [];
	}

	async function load() {
		const request = ++latestLoad;
		phase = 'loading';
		try {
			const found = await fetchReports(view === 'resolved' ? 'resolved' : 'open');
			if (request !== latestLoad) return;
			reports = found;
			phase = 'ready';
		} catch {
			if (request === latestLoad) phase = 'error';
		}
	}

	function show(report: TeamStayReport) {
		selected = report;
		refund = '';
		note = '';
		detailOpen = true;
	}

	function finish(bookingId: string) {
		reports = reports.filter((open) => open.bookingId !== bookingId);
		detailOpen = false;
	}

	async function decide(event: SubmitEvent) {
		event.preventDefault();
		const report = selected;
		if (!report || busy) return;
		const cents = refundCentsFrom(refund, report.amountCents);
		if (cents === null) {
			showToast(`Enter a refund from 0 to ${formatMoney(report.amountCents, 'usd')}.`);
			return;
		}
		if (demo) {
			finish(report.bookingId);
			showToast(`Demo: ${formatMoney(cents, 'usd')} refund not saved.`, { tone: 'info' });
			return;
		}
		busy = true;
		try {
			await decideReport(report.bookingId, cents, note);
			finish(report.bookingId);
			showToast('Decision saved.', { tone: 'info' });
		} catch (error) {
			showToast(toastMessage(error));
			detailOpen = false;
			void load();
		} finally {
			busy = false;
		}
	}

	function formatDate(value: string | undefined): string {
		if (!value) return '';
		return new Date(value).toLocaleDateString(undefined, {
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		});
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Disputes" area="Admin" tabs={ADMIN_TABS}>
	<div class="views">
		<Segmented
			options={VIEWS}
			bind:value={view}
			label="Dispute status"
			fullWidth={false}
			onchange={() => void load()}
		/>
	</div>
	{#if phase === 'loading'}
		<div class="bg-state-fill frame skeletons" aria-busy="true" aria-label="Loading disputes">
			{#each { length: SKELETON_ROWS }, index (index)}
				<Skeleton width="100%" height="22px" radius="6px" />
			{/each}
		</div>
	{:else if phase === 'error'}
		<ProfileEmpty
			image="/icons/guests.png"
			title="We could not load the disputes"
			message="This page is only for the Better Guests team."
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if reports.length === 0}
		<ProfileEmpty
			image="/icons/guests.png"
			title={view === 'resolved' ? 'No resolved disputes' : 'No open disputes'}
			message="Problems guests report during check-in show up here."
		/>
	{:else}
		{#if demo}<p class="notice" role="status">Demo data. Nothing you save here is real.</p>{/if}
		<div class="frame">
			<table>
				<thead>
					<tr>
						<th scope="col">Stay</th>
						<th scope="col">Guest</th>
						<th scope="col">Host</th>
						<th scope="col" class="number">Paid</th>
						<th scope="col">{view === 'resolved' ? 'Resolved' : 'Reported'}</th>
						{#if view === 'resolved'}<th scope="col" class="number">Refund</th>{/if}
						<th scope="col"><span class="visually-hidden">Action</span></th>
					</tr>
				</thead>
				<tbody>
					{#each reports as report (report.bookingId)}
						<tr>
							<td class="stay">{report.listingTitle}</td>
							<td>{report.guestName}</td>
							<td>{report.hostName}</td>
							<td class="number">{formatMoney(report.amountCents, 'usd')}</td>
							<td class="meta">
								{formatDate(view === 'resolved' ? report.resolvedAt : report.createdAt)}
							</td>
							{#if view === 'resolved'}
								<td class="number">{formatMoney(report.refundCents, 'usd')}</td>
							{/if}
							<td class="action">
								<Button
									size="sm"
									variant="secondary"
									onclick={() => {
										show(report);
									}}
								>
									{report.resolved || !report.canDecide ? 'View' : 'Decide'}
								</Button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</DashboardPage>

<Modal bind:open={detailOpen} title={selected?.listingTitle ?? 'Dispute'} narrow small>
	{#if selected}
		<form class="detail" onsubmit={decide}>
			<p class="meta">
				{selected.guestName} paid {formatMoney(selected.amountCents, 'usd')} to stay with {selected.hostName}
				· Reported {formatDate(selected.createdAt)}
			</p>
			<p class="words">{selected.details}</p>
			{#if selected.resolved}
				<p class="outcome">
					Refunded {formatMoney(selected.refundCents, 'usd')} · {formatDate(selected.resolvedAt)}
				</p>
				{#if selected.note}<p class="words">{selected.note}</p>{/if}
			{:else if !selected.canDecide}
				<p class="outcome" role="status">
					You are the guest or host on this stay, so another admin has to decide it.
				</p>
			{:else}
				{#if selected.cleaningFeeCents > 0}
					<p class="meta">
						This includes a {formatMoney(selected.cleaningFeeCents, 'usd')} cleaning fee. If the stay
						did not happen, refund the full amount. A smaller refund comes off the nights first, and the
						guest can still earn the rest of the fee back with chore photos.
					</p>
				{/if}
				<TextField label="Refund in dollars" inputmode="decimal" bind:value={refund} required />
				<TextField label="Note to guest and host (optional)" bind:value={note} maxlength={1000} />
				<Button type="submit" fullWidth loading={busy}>Save decision</Button>
			{/if}
		</form>
	{/if}
</Modal>

<style>
	.views {
		display: flex;
	}
	.notice {
		margin: 0;
		color: var(--bg-accent);
		font-size: 14px;
	}
	.frame {
		min-width: 0;
		overflow-x: auto;
		border-radius: 16px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.skeletons {
		display: flex;
		flex-direction: column;
		gap: 18px;
		padding: 20px 16px;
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
	.stay {
		font-weight: 600;
		text-wrap: pretty;
	}
	.number {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.action {
		text-align: right;
	}
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.detail {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.words {
		margin: 0;
		line-height: 1.5;
		overflow-wrap: anywhere;
		white-space: pre-line;
	}
	.outcome {
		margin: 0;
		font-weight: 600;
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
