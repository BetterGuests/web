<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { DEMO_IDENTITY_REVIEWS, isDemo } from '#lib/admin/demo.ts';
	import { failureOf, isSignedIn } from '#lib/api/api.ts';
	import {
		decideIdentityReview,
		listIdentityReviews,
		shortReasonLabel,
		type IdentityReview
	} from '#lib/api/identityReviews.ts';
	import type { Decision } from '#lib/api/proofs.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import IdPreview from './IdPreview.svelte';

	type Phase = 'loading' | 'auth' | 'forbidden' | 'ready' | 'error';

	const FORBIDDEN = 403;
	const PERSONA_INQUIRY_URL = 'https://app.withpersona.com/dashboard/inquiries/';
	const LOADING_ROWS = [1, 2, 3, 4];
	const NAME_REASONS = ['name_changed', 'name_unconfirmed'];

	const demo = isDemo(page.url);

	let phase = $state<Phase>('loading');
	let reviews = $state<IdentityReview[]>([]);
	let selectedId = $state<string | null>(null);
	let busy = $state<Decision | null>(null);
	let error = $state('');
	let notice = $state('');
	let failure = $state<unknown>(null);

	const selected = $derived(
		reviews.find((review) => review.verificationId === selectedId) ?? reviews[0]
	);
	const position = $derived(selected ? reviews.indexOf(selected) + 1 : 0);
	const oldestWaiting = $derived(reviews.at(0)?.completedAt);
	const nameChecks = $derived(
		reviews.filter((review) => review.reasons.some((reason) => NAME_REASONS.includes(reason)))
			.length
	);

	async function load() {
		if (demo) {
			reviews = [...DEMO_IDENTITY_REVIEWS];
			phase = 'ready';
			return;
		}
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			reviews = await listIdentityReviews();
			phase = 'ready';
		} catch (problem) {
			failure = problem;
			phase = failureOf(problem).status === FORBIDDEN ? 'forbidden' : 'error';
		}
	}

	function pick(review: IdentityReview) {
		selectedId = review.verificationId;
		error = '';
	}

	function nextAfter(review: IdentityReview): string | null {
		const index = reviews.indexOf(review);
		return (reviews[index + 1] ?? reviews[index - 1])?.verificationId ?? null;
	}

	async function decide(review: IdentityReview, decision: Decision) {
		if (busy) return;
		busy = decision;
		error = '';
		const following = nextAfter(review);
		const done = `${decision === 'approve' ? 'Approved' : 'Rejected'} ${displayName(review)}`;
		try {
			if (demo) {
				reviews = reviews.filter((open) => open.verificationId !== review.verificationId);
			} else {
				await decideIdentityReview(review.verificationId, decision);
				reviews = await listIdentityReviews();
			}
			notice = done;
			selectedId = following;
		} catch (problem) {
			error = failureOf(problem).message || 'That did not go through.';
		} finally {
			busy = null;
		}
	}

	function displayName(review: IdentityReview): string {
		return review.newName || 'No name read';
	}

	function initials(review: IdentityReview): string {
		const words = (review.newName || review.previousName).split(/\s+/).filter(Boolean);
		const first = words.at(0)?.at(0) ?? '?';
		const last = words.length > 1 ? (words.at(-1)?.at(0) ?? '') : '';
		return `${first}${last}`.toUpperCase();
	}

	function formatDate(value: string): string {
		return new Date(value).toLocaleDateString(undefined, {
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		});
	}

	function waitedFor(value: string): string {
		const minutes = Math.max(1, Math.round((Date.now() - Date.parse(value)) / 60_000));
		if (minutes < 60) return `${minutes} min`;
		const hours = Math.round(minutes / 60);
		if (hours < 48) return `${hours} h`;
		return `${Math.round(hours / 24)} days`;
	}

	function subtitle(review: IdentityReview): string {
		const checked = `Checked ${formatDate(review.completedAt)}`;
		return review.previousName ? `Last ID: ${review.previousName} · ${checked}` : checked;
	}

	function rowReasons(review: IdentityReview): string {
		const [first, ...rest] = review.reasons;
		if (!first) return 'Look closer';
		return rest.length > 0 ? `${shortReasonLabel(first)} +${rest.length}` : shortReasonLabel(first);
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<DashboardPage title="Review ID checks" area="Admin" tabs={ADMIN_TABS}>
	<div class="content id-review">
		{#if phase === 'loading'}
			<div class="bg-state-fill workspace" aria-busy="true" aria-label="Loading ID checks">
				<ul class="queue" aria-hidden="true">
					{#each LOADING_ROWS as row (row)}
						<li class="queue-skeleton">
							<Skeleton width="56px" height="56px" radius="16px" />
							<div class="skeleton-lines">
								<Skeleton width="70%" height="16px" radius="6px" />
								<Skeleton width="55%" height="13px" radius="6px" />
								<Skeleton width="40%" height="13px" radius="6px" />
							</div>
						</li>
					{/each}
				</ul>
				<div class="compare">
					<Skeleton height="100%" radius="22px" />
				</div>
			</div>
		{:else if phase === 'auth'}
			<p class="lede">Log in to review ID checks.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'forbidden'}
			<p class="lede" role="alert">This page is only for the Better Guests team.</p>
		{:else if phase === 'error'}
			<ProblemScreen error={failure} onretry={load} />
		{:else}
			<div class="toolbar">
				<dl class="stats">
					<div class="stat">
						<dt>Waiting</dt>
						<dd>{reviews.length}</dd>
					</div>
					<div class="stat">
						<dt>Oldest waiting</dt>
						<dd>{oldestWaiting ? waitedFor(oldestWaiting) : '—'}</dd>
					</div>
					<div class="stat">
						<dt>Name checks</dt>
						<dd>{nameChecks}</dd>
					</div>
				</dl>
				{#if demo}<span class="demo-tag">Demo</span>{/if}
				{#if notice}<p class="notice" role="status">{notice}</p>{/if}
			</div>

			{#if reviews.length === 0 || !selected}
				<ProfileEmpty
					image="/icons/id-card.webp"
					title="No ID checks waiting"
					message="All caught up."
					actionLabel="Check again"
					onaction={load}
				/>
			{:else}
				<div class="workspace">
					<ol class="queue" aria-label="Waiting ID checks">
						{#each reviews as review (review.verificationId)}
							<li>
								<button
									type="button"
									class="queue-item"
									class:current={review.verificationId === selected.verificationId}
									aria-current={review.verificationId === selected.verificationId
										? 'true'
										: undefined}
									onclick={() => {
										pick(review);
									}}
								>
									<span class="badge" aria-hidden="true">{initials(review)}</span>
									<span class="queue-text">
										<span class="queue-title">{displayName(review)}</span>
										<span class="queue-reason">{rowReasons(review)}</span>
										<span class="queue-meta">waiting {waitedFor(review.completedAt)}</span>
									</span>
								</button>
							</li>
						{/each}
					</ol>

					<section class="compare" aria-labelledby="compare-title">
						<header class="compare-head">
							<div class="compare-heading">
								<p class="eyebrow">{position} of {reviews.length}</p>
								<h2 id="compare-title">{displayName(selected)}</h2>
								<p class="sub">{subtitle(selected)}</p>
								<ul class="chips" aria-label="Flags">
									{#each selected.reasons as reason (reason)}
										<li class="chip">{shortReasonLabel(reason)}</li>
									{/each}
								</ul>
							</div>
							<!-- eslint-disable svelte/no-navigation-without-resolve -->
							<a
								class="persona"
								href={`${PERSONA_INQUIRY_URL}${encodeURIComponent(selected.inquiryId)}`}
								target="_blank"
								rel="noopener noreferrer"
							>
								Open in Persona
							</a>
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
						</header>

						<div class="detail-body">
							<IdPreview verificationId={selected.verificationId} {demo} />
						</div>

						<footer class="actions-bar">
							{#if error}<p class="error" role="alert">{error}</p>{/if}
							{#if selected.reasons.some((reason) => NAME_REASONS.includes(reason))}
								<p class="consequence">Approve resets property proofs</p>
							{/if}
							<div class="actions">
								<Button
									size="md"
									fullWidth
									loading={busy === 'approve'}
									disabled={busy !== null}
									onclick={() => decide(selected, 'approve')}
								>
									Approve
								</Button>
								<Button
									size="md"
									variant="danger"
									fullWidth
									loading={busy === 'reject'}
									disabled={busy !== null}
									onclick={() => decide(selected, 'reject')}
								>
									Reject
								</Button>
							</div>
						</footer>
					</section>
				</div>
			{/if}
		{/if}
	</div>
</DashboardPage>

<style>
	:global(html:has(.id-review)) {
		scrollbar-width: none;
	}
	:global(html:has(.id-review)::-webkit-scrollbar) {
		display: none;
	}
	.content {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 16px;
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 200px));
		gap: 12px;
		margin: 0;
	}
	.stat {
		padding: 14px 16px;
		border-radius: var(--bg-radius-card, 18px);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.stat dt {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.stat dd {
		margin: 4px 0 0;
		font-size: 28px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.demo-tag {
		padding: 4px 10px;
		border: 1px solid var(--bg-accent);
		border-radius: var(--bg-radius-pill, 999px);
		color: var(--bg-accent);
		font-size: 12px;
		font-weight: 600;
	}
	.notice {
		margin: 0;
		color: var(--bg-accent);
		font-size: 14px;
	}
	.workspace {
		display: grid;
		flex: 1 1 auto;
		grid-template-columns: minmax(260px, 340px) minmax(0, 1fr);
		gap: 16px;
		min-height: 560px;
	}
	.queue {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 2px;
		list-style: none;
	}
	.queue-item {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		height: 88px;
		padding: 12px;
		border: 1px solid transparent;
		border-radius: 18px;
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: border-color var(--bg-hover-time, 150ms) var(--bg-hover-ease, ease-out);
	}
	.queue-item:hover {
		border-color: var(--bg-hairline);
	}
	.queue-item.current {
		border-color: var(--bg-accent);
	}
	.queue-item:focus-visible {
		outline: 2px solid var(--bg-focus, var(--bg-accent));
		outline-offset: 2px;
	}
	.badge {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: 16px;
		background: var(--bg-sunken);
		color: var(--bg-ink-2);
		font-size: 18px;
		font-weight: 600;
	}
	.queue-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.queue-title,
	.queue-reason,
	.queue-meta {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.queue-title {
		font-size: 16px;
		font-weight: 600;
	}
	.queue-reason {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.queue-meta {
		color: var(--bg-ink-3);
		font-size: 13px;
	}
	.queue-skeleton {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 12px;
		height: 88px;
		padding: 12px;
	}
	.skeleton-lines {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8px;
	}
	.compare {
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.compare-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		padding: 16px 18px;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.compare-heading {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.eyebrow {
		margin: 0;
		color: var(--bg-ink-3);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}
	.compare-heading h2 {
		margin: 0;
		font-size: 22px;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.sub {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}
	.chip {
		padding: 4px 10px;
		border-radius: var(--bg-radius-pill, 999px);
		background: color-mix(in srgb, #e8b04a 16%, transparent);
		color: #e8b04a;
		font-size: 12px;
		font-weight: 600;
	}
	.persona {
		flex: 0 0 auto;
		color: var(--bg-accent);
		font-size: 14px;
		font-weight: 600;
		text-decoration: none;
	}
	.persona:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.detail-body {
		flex: 1 1 auto;
		min-height: 0;
		overflow-y: auto;
		scrollbar-width: none;
	}
	.detail-body::-webkit-scrollbar {
		display: none;
	}
	.actions-bar {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 12px 18px 16px;
		border-top: 1px solid var(--bg-hairline);
	}
	.actions {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
	}
	.consequence {
		margin: 0;
		color: var(--bg-ink-3);
		font-size: 12px;
	}
	.error {
		margin: 0;
		color: var(--bg-error, #b3261e);
		font-size: 14px;
	}
	@media (min-width: 861px) {
		:global(.shell:has(.id-review)) {
			height: 100dvh;
			overflow: hidden;
		}
		:global(.shell:has(.id-review) .body) {
			min-height: 0;
			padding-bottom: 24px;
		}
		.content,
		.workspace {
			min-height: 0;
		}
		.queue {
			min-height: 0;
			overflow-y: auto;
			scrollbar-width: none;
		}
		.queue::-webkit-scrollbar {
			display: none;
		}
	}
	@media (max-width: 860px) {
		.workspace {
			grid-template-columns: minmax(0, 1fr);
		}
		.queue {
			flex-direction: row;
			overflow-x: auto;
			scrollbar-width: none;
			scroll-snap-type: x proximity;
		}
		.queue::-webkit-scrollbar {
			display: none;
		}
		.queue li {
			flex: 0 0 min(280px, 80vw);
			scroll-snap-align: start;
		}
		.stats {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
