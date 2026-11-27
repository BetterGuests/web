<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { DEMO_STAY_REPORTS, isDemo } from '#lib/admin/demo.ts';
	import { decideReport, listOpenReports } from '#lib/api/cancellations.ts';
	import { formatMoney } from '#lib/api/bookings.ts';
	import { Button, Skeleton, TextField } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import { refundCentsFrom } from '#lib/trips/cancellation.ts';
	import type { StayReport } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let reports = $state<StayReport[]>([]);
	let refunds = $state<Record<string, string>>({});
	let notes = $state<Record<string, string>>({});
	let busyId = $state<string | null>(null);
	const demo = isDemo(page.url);

	async function load() {
		phase = 'loading';
		try {
			reports = demo ? [...DEMO_STAY_REPORTS] : await listOpenReports();
			for (const report of reports) {
				refunds[report.bookingId] ??= '';
				notes[report.bookingId] ??= '';
			}
			phase = 'ready';
		} catch {
			phase = 'error';
		}
	}

	async function decide(event: SubmitEvent, report: StayReport) {
		event.preventDefault();
		if (busyId) return;
		const cents = refundCentsFrom(refunds[report.bookingId] ?? '', report.amountCents);
		if (cents === null) {
			showToast(`Enter a refund from 0 to ${formatMoney(report.amountCents, 'usd')}.`);
			return;
		}
		if (demo) {
			reports = reports.filter((open) => open.bookingId !== report.bookingId);
			showToast(`Demo: ${formatMoney(cents, 'usd')} refund not saved.`, { tone: 'info' });
			return;
		}
		busyId = report.bookingId;
		try {
			await decideReport(report.bookingId, cents, notes[report.bookingId] ?? '');
			reports = reports.filter((open) => open.bookingId !== report.bookingId);
			showToast('Decision saved.', { tone: 'info' });
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busyId = null;
		}
	}

	function formatDate(value: string): string {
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

<DashboardPage title="Guest reports" area="Admin" tabs={ADMIN_TABS}>
	{#if phase === 'loading'}
		<div class="bg-state-fill report-loading" aria-busy="true" aria-label="Loading reports">
			<Skeleton width="60%" height="22px" radius="6px" />
			<Skeleton width="35%" height="14px" radius="6px" />
			<Skeleton width="90%" height="14px" radius="6px" />
			<Skeleton height="56px" radius="14px" />
			<Skeleton height="56px" radius="14px" />
			<Skeleton width="160px" height="44px" radius="var(--bg-radius-pill)" />
		</div>
	{:else if phase === 'error'}
		<ProfileEmpty
			image="/icons/guests.png"
			title="We could not load the reports"
			message="This page is only for the Better Guests team."
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if reports.length === 0}
		<ProfileEmpty
			image="/icons/guests.png"
			title="No open reports"
			message="Problems guests report during check-in show up here."
		/>
	{:else}
		{#if demo}<p class="notice" role="status">Demo data. Nothing you save here is real.</p>{/if}
		<p class="lede" role="status">
			{`${reports.length} ${reports.length === 1 ? 'report is' : 'reports are'} open.`}
		</p>
		<ul class="row">
			{#each reports as report (report.bookingId)}
				<li class="card">
					<form onsubmit={(event) => decide(event, report)}>
						<h2>{report.listingTitle}</h2>
						<p class="meta">
							Guest paid {formatMoney(report.amountCents, 'usd')} · Reported {formatDate(
								report.createdAt
							)}
						</p>
						<p class="words">{report.details}</p>
						<TextField
							label="Refund in dollars"
							inputmode="decimal"
							bind:value={refunds[report.bookingId]}
							required
						/>
						<TextField
							label="Note to guest and host (optional)"
							bind:value={notes[report.bookingId]}
							maxlength={1000}
						/>
						<Button type="submit" loading={busyId === report.bookingId}>Save decision</Button>
					</form>
				</li>
			{/each}
		</ul>
	{/if}
</DashboardPage>

<style>
	.report-loading {
		gap: 14px;
	}
	.lede,
	.notice {
		margin: 0;
		font-size: 15px;
		color: var(--bg-ink-2);
	}
	.notice {
		color: var(--bg-accent);
		font-size: 14px;
	}
	.row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(380px, 88vw);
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
	.card {
		display: flex;
		min-width: 0;
		scroll-snap-align: start;
	}
	form {
		flex: 1;
		min-width: 0;
	}
	.report-loading {
		max-width: 600px;
	}
	.report-loading,
	form {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 20px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	h2 {
		margin: 0;
		font-size: 19px;
		font-weight: 600;
	}
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.words {
		margin: 0;
		line-height: 1.5;
		overflow-wrap: anywhere;
		white-space: pre-line;
	}
</style>
