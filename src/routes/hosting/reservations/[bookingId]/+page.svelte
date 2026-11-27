<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import ReportButton from '#lib/components/ReportButton.svelte';
	import ReviewSummary from '#lib/components/ReviewSummary.svelte';
	import type { PageProps } from './$types';
	import type { ReviewDecision } from '#lib/cashback/types.ts';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button, TopBar, TextField } from '#lib/brand/index.ts';
	import { formatMoney, formatWhen, isReviewOpen } from '#lib/cashback/bundles.ts';
	import { reviewSubmission } from '#lib/cashback/cashback.ts';
	import { describeError } from '#lib/cashback/cashbackErrors.ts';

	let { data }: PageProps = $props();

	const trip = $derived(data.trip);
	const waiting = $derived(
		(trip?.bundles ?? []).flatMap((b) =>
			b.tasks.filter((t) => t.status === 'checking').map((t) => ({ ...t, bundleLabel: b.label }))
		)
	);

	const reviewOpen = $derived(trip ? isReviewOpen(trip) : false);

	let busyKey = $state<string | null>(null);
	let noteKey = $state<string | null>(null);
	let note = $state('');
	let noteError = $state('');
	let errors = $state<Record<string, string>>({});
	let result = $state<{ label: string; text: string } | null>(null);

	const NOTE_REQUIRED = 'Tell your guest why.';

	async function review(
		t: { key: string; label: string; submissionId?: string },
		decision: ReviewDecision
	) {
		if (!t.submissionId || busyKey) return;
		const text = note.trim();
		if (decision === 'reject' && !text) {
			noteError = NOTE_REQUIRED;
			return;
		}
		busyKey = t.key;
		errors = {};
		noteError = '';
		try {
			await reviewSubmission(t.submissionId, decision, text);
			result = {
				label: t.label,
				text: decision === 'reject' ? 'Rejected. This bundle will not pay cash back.' : 'Accepted.'
			};
			noteKey = null;
			note = '';
		} catch (error) {
			errors[t.key] = describeError(error);
		} finally {
			busyKey = null;
		}
		await refreshAll();
	}

	function openNote(key: string) {
		noteKey = key;
		note = '';
		noteError = '';
	}

	let brokenPhotos = $state<Record<string, boolean>>({});
</script>

<svelte:head>
	<title>{trip ? `${trip.listingTitle} · ` : ''}Task photos · BetterGuests</title>
</svelte:head>

{#if !trip}
	<ProblemScreen
		error={data.error}
		onretry={refreshAll}
		backHref="/hosting"
		barTitle="Task photos"
	/>
{:else}
	<div class="screen">
		<TopBar backHref="/hosting" title="Task photos" />

		<main class="content">
			<h1 class="serif">Photos <em>waiting.</em></h1>
			<p class="lede">
				{#if !reviewOpen}
					Review closed on {formatWhen(trip.settlesAt)}.
				{:else if waiting.length}
					Reject anything not done by {formatWhen(trip.settlesAt)}. After that, every photo you have
					not rejected counts and its cash back comes out of your payout.
				{:else}
					Nothing is waiting for you.
				{/if}
			</p>

			<p class="meta">{trip.listingTitle}</p>
			<ReviewSummary source="guest" id={data.bookingId} />
			<Button variant="secondary" size="md" href="/trips/{data.bookingId}">
				Check-in status and guest
			</Button>
			{#key data.bookingId}
				<ReportButton
					target="guest"
					label="Report your guest"
					name="your guest"
					context={{ bookingId: data.bookingId }}
				/>
			{/key}

			{#if data.reviews?.canReview}
				<section class="card notice review-prompt" aria-label="Review your guest">
					<p class="lede">
						<b>How was {data.reviews.subjectName}?</b> Three quick taps. It helps other hosts say yes.
					</p>
					<Button size="md" href="/reviews/{data.bookingId}"
						>Review {data.reviews.subjectName}</Button
					>
				</section>
			{/if}

			{#if result}
				<section class="card notice" role="status">
					<p class="lede"><b>{result.label}.</b> {result.text}</p>
					<Button variant="ghost" size="sm" onclick={() => (result = null)}>Dismiss</Button>
				</section>
			{/if}

			{#each reviewOpen ? waiting : [] as t (t.key)}
				<section class="card item" aria-label={t.label}>
					<div class="frame">
						{#if t.photoUrl && !brokenPhotos[t.photoUrl]}
							<img
								src={t.photoUrl}
								alt="Guest photo of {t.label.toLowerCase()}"
								onerror={() => t.photoUrl && (brokenPhotos[t.photoUrl] = true)}
							/>
						{:else}
							<span class="meta nophoto">Photo preview is not available.</span>
						{/if}
					</div>
					<div class="body">
						<h2 class="serif">{t.label}</h2>
						<p class="meta">{t.bundleLabel} · {t.hint}</p>

						{#if !t.submissionId}
							<p class="error" role="alert">
								We cannot review this photo here yet. The server did not send its id.
							</p>
						{:else if noteKey === t.key}
							<form
								class="note"
								onsubmit={(e) => {
									e.preventDefault();
									void review(t, 'reject');
								}}
							>
								<TextField
									label="Why are you rejecting it?"
									bind:value={note}
									error={noteError}
									maxlength={500}
									required
								/>
								<div class="actions">
									<Button variant="danger" type="submit" size="md" loading={busyKey === t.key}
										>Reject photo</Button
									>
									<Button
										variant="ghost"
										size="sm"
										disabled={busyKey === t.key}
										onclick={() => (noteKey = null)}>Cancel</Button
									>
								</div>
							</form>
						{:else}
							<div class="actions">
								<Button
									size="md"
									loading={busyKey === t.key}
									disabled={!!busyKey}
									onclick={() => review(t, 'approve')}>Accept</Button
								>
								<Button
									size="md"
									variant="danger"
									disabled={!!busyKey}
									onclick={() => {
										openNote(t.key);
									}}>Reject</Button
								>
							</div>
						{/if}
						{#if errors[t.key]}<p class="error" role="alert">{errors[t.key]}</p>{/if}
					</div>
				</section>
			{/each}

			<section class="card refunds" aria-label="Cash back">
				<h2 class="serif">Cash back</h2>
				<p class="row">
					<span>{trip.settlement === 'settled' ? 'Returned to your guest' : 'On track'}</span>
					<span>{formatMoney(trip.settlement === 'settled' ? trip.earned : trip.expected)}</span>
				</p>
				<p class="meta">Capped at {formatMoney(trip.cap)} for this stay.</p>
				<Button variant="secondary" size="md" href={resolve('/hosting/payouts')}>Payouts</Button>
			</section>
		</main>
	</div>
{/if}

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.serif {
		font-family: var(--bg-sans);
		font-weight: 500;
		font-optical-sizing: auto;
		letter-spacing: -0.06em;
	}
	em {
		font-style: italic;
		color: var(--bg-accent);
	}
	.screen {
		max-width: 560px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 8px 20px max(24px, env(safe-area-inset-bottom));
		box-sizing: border-box;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	h1 {
		margin: 4px 0 0;
		font-size: 36px;
		line-height: 1;
	}
	h2 {
		margin: 0;
		font-size: 24px;
		line-height: 1.1;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.45;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
		line-height: 1.45;
	}
	.card {
		overflow: hidden;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.notice {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		padding: 16px;
	}
	.item .frame {
		display: flex;
		align-items: center;
		justify-content: center;
		aspect-ratio: 4 / 3;
		background: var(--bg-sunken);
	}
	.frame img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 16px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
	}
	.note {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.refunds {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 16px;
	}
	.row {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		margin: 0;
		font-size: 14px;
	}
</style>
