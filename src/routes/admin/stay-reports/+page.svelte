<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { DEMO_STAY_REPORTS, isDemo } from '#lib/admin/demo.ts';
	import { decideReport, listStayReports } from '#lib/api/cancellations.ts';
	import { Button, Skeleton, TextField, Toggle } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import type { TeamStayReport } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	const SKELETON_ROWS = 5;

	let showResolved = $state(false);
	const view = $derived(showResolved ? 'resolved' : 'open');
	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let reports = $state<TeamStayReport[]>([]);
	let selected = $state<TeamStayReport | null>(null);
	let detailOpen = $state(false);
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
			const found = await fetchReports(view);
			if (request !== latestLoad) return;
			reports = found;
			phase = 'ready';
		} catch {
			if (request === latestLoad) phase = 'error';
		}
	}

	function show(report: TeamStayReport) {
		selected = report;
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
		if (demo) {
			finish(report.bookingId);
			showToast('Demo: decision not saved.', { tone: 'info' });
			return;
		}
		busy = true;
		try {
			await decideReport(report.bookingId, note);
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
		<Toggle
			label="Show resolved"
			divider={false}
			bind:checked={showResolved}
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
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if reports.length === 0}
		<ProfileEmpty
			image="/icons/guests.png"
			title={view === 'resolved' ? 'No resolved disputes' : 'No open disputes'}
		/>
	{:else}
		{#if demo}<p class="notice" role="status">Demo data. Nothing is saved.</p>{/if}
		<div class="frame">
			<table>
				<thead>
					<tr>
						<th scope="col">Stay</th>
						<th scope="col">Guest</th>
						<th scope="col">Host</th>
						<th scope="col">{view === 'resolved' ? 'Resolved' : 'Reported'}</th>
						<th scope="col"><span class="visually-hidden">Action</span></th>
					</tr>
				</thead>
				<tbody>
					{#each reports as report (report.bookingId)}
						<tr>
							<td class="stay">{report.listingTitle}</td>
							<td>{report.guestName}</td>
							<td>{report.hostName}</td>
							<td class="meta">
								{formatDate(view === 'resolved' ? report.resolvedAt : report.createdAt)}
							</td>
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

<Modal bind:open={detailOpen} title={selected?.listingTitle ?? 'Dispute'} narrow>
	{#if selected}
		<form class="detail" onsubmit={decide}>
			<p class="meta">
				{selected.guestName} stayed with {selected.hostName} · Reported {formatDate(
					selected.createdAt
				)}
			</p>
			<p class="words">{selected.details}</p>
			{#if selected.resolved}
				<p class="outcome">Resolved · {formatDate(selected.resolvedAt)}</p>
				{#if selected.note}<p class="words">{selected.note}</p>{/if}
			{:else if !selected.canDecide}
				<p class="outcome" role="status">This is your stay. Another admin must decide it.</p>
			{:else}
				<TextField label="Note to guest and host (optional)" bind:value={note} maxlength={1000} />
				<Button type="submit" fullWidth loading={busy}>Save decision</Button>
			{/if}
		</form>
	{/if}
</Modal>

<style>
	.views {
		width: fit-content;
	}
	.notice {
		margin: 0;
		color: var(--bg-accent);
		font-size: 14px;
	}
	.frame {
		min-width: 0;
		overflow-x: auto;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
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
