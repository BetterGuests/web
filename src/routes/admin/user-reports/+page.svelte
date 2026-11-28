<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { DEMO_USER_REPORTS, isDemo } from '#lib/admin/demo.ts';
	import {
		decideUserReport,
		listUserReports,
		type ReportOutcome,
		type UserReport
	} from '#lib/api/userReports.ts';
	import { Button, Skeleton, TextField } from '#lib/brand/index.ts';
	import BanDialog from '#lib/components/BanDialog.svelte';
	import Segmented from '#lib/brand/components/Segmented.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import { reasonLabel } from '#lib/reports/reports.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	const VIEWS = [
		{ value: 'open', label: 'Open' },
		{ value: 'closed', label: 'Closed' }
	];
	const TARGET_LABELS = { listing: 'Listing', host: 'Host', guest: 'Guest' } as const;
	const OUTCOME_LABELS = { actioned: 'Action taken', dismissed: 'Dismissed' } as const;

	let view = $state('open');
	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let reports = $state<UserReport[]>([]);
	let notes = $state<Record<string, string>>({});
	let busyId = $state<string | null>(null);
	let banning = $state<UserReport | null>(null);
	let latestLoad = 0;
	const demo = isDemo(page.url);

	async function fetchReports(status: 'open' | 'closed'): Promise<UserReport[]> {
		if (!demo) return listUserReports(status);
		return status === 'open' ? [...DEMO_USER_REPORTS] : [];
	}

	async function load() {
		const request = ++latestLoad;
		phase = 'loading';
		try {
			const found = await fetchReports(view === 'closed' ? 'closed' : 'open');
			if (request !== latestLoad) return;
			for (const report of found) notes[report.id] ??= '';
			reports = found;
			phase = 'ready';
		} catch {
			if (request === latestLoad) phase = 'error';
		}
	}

	async function decide(report: UserReport, outcome: ReportOutcome) {
		if (busyId) return;
		if (demo) {
			reports = reports.filter((open) => open.id !== report.id);
			showToast('Demo: nothing was saved.', { tone: 'info' });
			return;
		}
		busyId = report.id;
		try {
			await decideUserReport(report.id, outcome, notes[report.id] ?? '');
			reports = reports.filter((open) => open.id !== report.id);
			showToast('Report closed.', { tone: 'info' });
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busyId = null;
		}
	}

	async function closeBannedCase(report: UserReport) {
		if (report.status !== 'open') return;
		busyId = report.id;
		try {
			if (!demo) await decideUserReport(report.id, 'actioned', notes[report.id] ?? '');
			reports = reports.filter((open) => open.id !== report.id);
		} catch {
			showToast(
				`${report.subjectName} is banned, but the report is still open. Use Mark action taken.`
			);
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

	function origin(report: UserReport): string {
		if (report.bookingId) return 'Sent from a booking';
		return report.fromConversation ? 'Sent from messages' : 'Sent from a public page';
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Safety reports" area="Admin" tabs={ADMIN_TABS}>
	<div class="views">
		<Segmented
			options={VIEWS}
			bind:value={view}
			label="Report status"
			fullWidth={false}
			onchange={() => void load()}
		/>
	</div>
	{#if phase === 'loading'}
		<div class="bg-state-fill report-loading" aria-busy="true" aria-label="Loading reports">
			<Skeleton width="60%" height="22px" radius="6px" />
			<Skeleton width="35%" height="14px" radius="6px" />
			<Skeleton width="90%" height="14px" radius="6px" />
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
			title={view === 'closed' ? 'No closed reports' : 'No open reports'}
			message="Reports about listings, hosts and guests show up here."
		/>
	{:else}
		{#if demo}<p class="notice" role="status">Demo data. Nothing you save here is real.</p>{/if}
		<p class="lede" role="status">
			{`${reports.length} ${reports.length === 1 ? 'report is' : 'reports are'} ${view}.`}
		</p>
		<ul class="row">
			{#each reports as report (report.id)}
				<li class="card">
					<article>
						<p class="meta">
							{TARGET_LABELS[report.target]} · {reasonLabel(report.reason)}
						</p>
						<h2>{report.target === 'listing' ? report.listingTitle : report.subjectName}</h2>
						<p class="meta">
							{#if report.target === 'listing'}
								Hosted by {report.subjectName}
							{:else}
								{report.listingTitle}
							{/if}
							{#if report.listingId}
								· <a href={resolve('/stays/[id]', { id: report.listingId })}>View listing</a>
							{/if}
						</p>
						<p class="words">{report.details}</p>
						<p class="meta">
							From {report.reporterName} · {formatDate(report.createdAt)} · {origin(report)}
						</p>
						{#if report.subjectReports > 1}
							<p class="repeat">
								{report.subjectReports} reports about {report.subjectName} in total.
							</p>
						{/if}
						{#if report.status === 'open'}
							<TextField
								label="Team note (optional)"
								bind:value={notes[report.id]}
								maxlength={1000}
							/>
							<div class="actions">
								<Button
									size="md"
									loading={busyId === report.id}
									disabled={busyId !== null}
									onclick={() => void decide(report, 'actioned')}
								>
									Mark action taken
								</Button>
								<Button
									size="md"
									variant="secondary"
									disabled={busyId !== null}
									onclick={() => void decide(report, 'dismissed')}
								>
									Dismiss
								</Button>
							</div>
						{:else}
							<p class="outcome">
								{OUTCOME_LABELS[report.status]}{report.resolvedAt
									? ` · ${formatDate(report.resolvedAt)}`
									: ''}
							</p>
							{#if report.note}<p class="words">{report.note}</p>{/if}
						{/if}
						<div>
							<Button
								size="sm"
								variant="danger"
								disabled={busyId !== null}
								onclick={() => (banning = report)}
							>
								Ban {report.subjectName}
							</Button>
						</div>
					</article>
				</li>
			{/each}
		</ul>
	{/if}
</DashboardPage>

<BanDialog
	person={banning && { accountId: banning.subjectId, name: banning.subjectName }}
	{demo}
	onclose={() => (banning = null)}
	onbanned={() => {
		if (banning) void closeBannedCase(banning);
	}}
/>

<style>
	.views {
		display: flex;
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
	article,
	.report-loading {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 20px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	article {
		flex: 1;
		min-width: 0;
	}
	.report-loading {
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
	.meta a {
		color: inherit;
	}
	.words {
		margin: 0;
		line-height: 1.5;
		overflow-wrap: anywhere;
		white-space: pre-line;
	}
	.repeat {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
	.outcome {
		margin: 0;
		font-size: 14px;
		font-weight: 600;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: auto;
	}
</style>
