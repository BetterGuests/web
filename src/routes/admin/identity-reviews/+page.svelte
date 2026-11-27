<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { DEMO_IDENTITY_REVIEWS, isDemo } from '#lib/admin/demo.ts';
	import { failureOf, isSignedIn } from '#lib/api/api.ts';
	import {
		decideIdentityReview,
		listIdentityReviews,
		reasonLabel,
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

	const LOADING_CARDS = [1, 2, 3];

	let phase = $state<Phase>('loading');
	let reviews = $state<IdentityReview[]>([]);
	let busyId = $state<string | null>(null);
	let errors = $state<Record<string, string>>({});
	let notice = $state('');
	let failure = $state<unknown>(null);
	let opened = $state<Record<string, boolean>>({});
	const demo = isDemo(page.url);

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
		} catch (error) {
			failure = error;
			phase = failureOf(error).status === FORBIDDEN ? 'forbidden' : 'error';
		}
	}

	async function decide(review: IdentityReview, decision: Decision) {
		if (busyId) return;
		if (demo) {
			reviews = reviews.filter((open) => open.verificationId !== review.verificationId);
			notice = decision === 'approve' ? 'Demo: ID check approved.' : 'Demo: ID check rejected.';
			return;
		}
		busyId = review.verificationId;
		errors = { ...errors, [review.verificationId]: '' };
		try {
			await decideIdentityReview(review.verificationId, decision);
			notice = decision === 'approve' ? 'ID check approved.' : 'ID check rejected.';
		} catch (error) {
			errors = {
				...errors,
				[review.verificationId]: failureOf(error).message || 'That did not go through.'
			};
		}
		try {
			reviews = await listIdentityReviews();
		} catch (error) {
			failure = error;
			phase = 'error';
		} finally {
			busyId = null;
		}
	}

	function changesName(review: IdentityReview): boolean {
		return review.reasons.some((reason) => reason.startsWith('name_'));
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

<svelte:head>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<DashboardPage title="Review ID checks" area="Admin" tabs={ADMIN_TABS}>
	<div class="content">
		{#if phase === 'loading'}
			<div class="bg-state-fill loading" aria-busy="true" aria-label="Loading ID checks">
				<Skeleton width="min(520px, 80%)" height="16px" radius="6px" />
				<ul class="row" aria-hidden="true">
					{#each LOADING_CARDS as card (card)}
						<li class="card">
							<Skeleton width="65%" height="22px" radius="6px" />
							<Skeleton width="80%" height="14px" radius="6px" />
							<Skeleton width="60%" height="14px" radius="6px" />
							<Skeleton width="45%" height="12px" radius="6px" />
							<div class="loading-action">
								<Skeleton height="44px" radius="var(--bg-radius-pill)" />
							</div>
						</li>
					{/each}
				</ul>
			</div>
		{:else if phase === 'auth'}
			<p class="lede">Log in to review ID checks.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'forbidden'}
			<p class="lede" role="alert">This page is only for the Better Guests team.</p>
		{:else if phase === 'error'}
			<ProblemScreen error={failure} onretry={load} />
		{:else if reviews.length === 0}
			<ProfileEmpty
				image="/icons/id-card.webp"
				title="No ID checks waiting"
				message="ID checks that need a person to look show up here."
				actionLabel="Check again"
				onaction={load}
			/>
		{:else}
			{#if demo}<p class="notice" role="status">Demo data. Nothing you click here is saved.</p>{/if}
			<p class="lede" role="status">
				{`${reviews.length} ${reviews.length === 1 ? 'ID check is' : 'ID checks are'} waiting. Open each one in Persona before you decide.`}
			</p>
			{#if notice}<p class="notice" role="status">{notice}</p>{/if}

			<ul class="row">
				{#each reviews as review (review.verificationId)}
					<li class="card" class:open={opened[review.verificationId]}>
						<h2 class="name">{review.newName || 'No name on file'}</h2>
						{#if review.previousName}
							<p class="owner">Last ID: <strong>{review.previousName}</strong></p>
						{/if}
						{#each review.reasons as reason (reason)}
							<p class="owner">{reasonLabel(reason)}</p>
						{/each}
						<p class="meta">Checked {formatDate(review.completedAt)}</p>
						<div class="links">
							<Button
								size="sm"
								variant="ghost"
								aria-expanded={opened[review.verificationId] ?? false}
								onclick={() =>
									(opened = {
										...opened,
										[review.verificationId]: !opened[review.verificationId]
									})}
							>
								{opened[review.verificationId] ? 'Hide ID' : 'Show ID'}
							</Button>
							<!-- eslint-disable svelte/no-navigation-without-resolve -->
							<a
								class="doc"
								href={`${PERSONA_INQUIRY_URL}${encodeURIComponent(review.inquiryId)}`}
								target="_blank"
								rel="noopener noreferrer"
							>
								Open in Persona
							</a>
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
						</div>
						{#if opened[review.verificationId]}
							<IdPreview verificationId={review.verificationId} {demo} />
						{/if}
						{#if changesName(review)}
							<p class="hint">Approving sends this host’s property documents back for new proof.</p>
						{/if}
						{#if errors[review.verificationId]}
							<p class="error" role="alert">{errors[review.verificationId]}</p>
						{/if}
						<div class="actions">
							<Button
								size="md"
								loading={busyId === review.verificationId}
								onclick={() => decide(review, 'approve')}>Approve</Button
							>
							<Button
								size="md"
								variant="danger"
								disabled={busyId === review.verificationId}
								onclick={() => decide(review, 'reject')}>Reject</Button
							>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</DashboardPage>

<style>
	.content {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.notice {
		margin: 0;
		color: var(--bg-accent);
		font-size: 14px;
	}
	.loading {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.loading .card {
		gap: 10px;
		min-height: 220px;
	}
	.loading-action {
		margin-top: auto;
	}
	.row {
		display: flex;
		align-items: flex-start;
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
		flex: 0 0 min(340px, 88vw);
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
		padding: 18px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		scroll-snap-align: start;
	}
	.name {
		margin: 0;
		font-size: 20px;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.owner {
		margin: 0;
		font-size: 16px;
		overflow-wrap: anywhere;
	}
	.meta,
	.hint {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.hint {
		font-size: 12px;
	}
	.card.open {
		flex-basis: min(560px, 88vw);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 14px;
		margin-top: 6px;
	}
	.doc {
		color: var(--bg-accent);
		font-size: 15px;
		font-weight: 600;
		text-underline-offset: 3px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 12px;
	}
	.error {
		margin: 6px 0 0;
		color: var(--bg-danger, #b3261e);
		font-size: 14px;
	}
</style>
