<script lang="ts">
	import type { PageProps } from './$types';
	import type { Refund } from '#lib/cashback/types.ts';
	import { refreshAll } from '$app/navigation';
	import { Button, TopBar, TextField } from '#lib/brand/index.ts';
	import { formatMoney, refundLine } from '#lib/cashback/bundles.ts';
	import { reviewSubmission } from '#lib/cashback/cashback.ts';
	import { describeError } from '#lib/cashback/cashbackErrors.ts';

	let { data }: PageProps = $props();

	const trip = $derived(data.trip);
	const waiting = $derived(
		(trip?.bundles ?? []).flatMap((b) =>
			b.tasks.filter((t) => t.status === 'checking').map((t) => ({ ...t, bundleLabel: b.label }))
		)
	);

	let busyKey = $state<string | null>(null);
	let noteKey = $state<string | null>(null);
	let note = $state('');
	let noteError = $state('');
	let errors = $state<Record<string, string>>({});
	let result = $state<{ label: string; text: string; bad: boolean } | null>(null);
	let retrying = $state(false);

	type Decision = 'approve' | 'retake';

	const NOTE_REQUIRED = 'Tell your guest what to fix.';

	async function review(
		t: { key: string; label: string; submissionId?: string },
		decision: Decision
	) {
		if (!t.submissionId || busyKey) return;
		const text = note.trim();
		if (decision === 'retake' && !text) {
			noteError = NOTE_REQUIRED;
			return;
		}
		busyKey = t.key;
		errors = {};
		noteError = '';
		try {
			const { refund } = await reviewSubmission(t.submissionId, decision, text);
			result = summarize(t.label, decision, refund);
			noteKey = null;
			note = '';
		} catch (error) {
			errors[t.key] = describeError(error);
		} finally {
			busyKey = null;
		}
		await refreshAll();
	}

	function summarize(label: string, decision: Decision, refund: Refund | undefined) {
		if (decision === 'retake') {
			return { label, text: 'Your guest will be asked to retake it.', bad: false };
		}
		if (refund) {
			return {
				label,
				text: `Bundle done. ${refundLine(refund)}.`,
				bad: refund.status === 'failed'
			};
		}
		return {
			label,
			text: 'Approved. The bundle is not complete yet, so no refund yet.',
			bad: false
		};
	}

	function openNote(key: string) {
		noteKey = key;
		note = '';
		noteError = '';
	}

	async function retry() {
		retrying = true;
		await refreshAll();
		retrying = false;
	}

	let brokenPhotos = $state<Record<string, boolean>>({});
</script>

<svelte:head>
	<title>{trip ? `${trip.listingTitle} · ` : ''}Task photos · BetterGuests</title>
</svelte:head>

<div class="screen">
	<TopBar backHref="/hosting" title="Task photos" />

	<main class="content">
		{#if !trip}
			<h1 class="serif">We could not <em>load this.</em></h1>
			<section class="card notice" role="alert">
				<p class="lede">{describeError(data.error)}</p>
				<Button size="md" loading={retrying} onclick={retry}>Try again</Button>
			</section>
		{:else}
			<h1 class="serif">Photos <em>waiting.</em></h1>
			<p class="lede">
				{waiting.length
					? `${waiting.length} ${waiting.length === 1 ? 'photo is' : 'photos are'} waiting for you. Each finished bundle refunds your guest.`
					: 'Nothing is waiting for you.'}
			</p>

			<p class="meta">{trip.listingTitle}</p>

			{#if result}
				<section class="card notice" class:bad={result.bad} role="status">
					<p class="lede"><b>{result.label}.</b> {result.text}</p>
					<Button variant="ghost" size="sm" onclick={() => (result = null)}>Dismiss</Button>
				</section>
			{/if}

			{#each waiting as t (t.key)}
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
									void review(t, 'retake');
								}}
							>
								<TextField
									label="What should they fix?"
									bind:value={note}
									error={noteError}
									maxlength={500}
									required
								/>
								<div class="actions">
									<Button type="submit" size="md" loading={busyKey === t.key}>Send note</Button>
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
									onclick={() => review(t, 'approve')}>Approve</Button
								>
								<Button
									size="md"
									variant="secondary"
									disabled={!!busyKey}
									onclick={() => {
										openNote(t.key);
									}}>Not done well</Button
								>
							</div>
						{/if}
						{#if errors[t.key]}<p class="error" role="alert">{errors[t.key]}</p>{/if}
					</div>
				</section>
			{/each}

			{#if trip.bundles.some((b) => b.refundStatus)}
				<section class="card refunds" aria-label="Refunds">
					<h2 class="serif">Refunds</h2>
					{#each trip.bundles.filter((b) => b.refundStatus) as b (b.key)}
						<p class="row">
							<span>{b.label}</span>
							<span class:error={b.refundStatus === 'failed'}
								>{refundLine({ amount: b.amount, status: b.refundStatus })}</span
							>
						</p>
					{/each}
					<p class="meta">Total refunded to guest so far: {formatMoney(trip.earned)}</p>
				</section>
			{/if}
		{/if}
	</main>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.serif {
		font-family: var(--bg-serif);
		font-weight: 400;
		font-optical-sizing: auto;
		letter-spacing: -0.03em;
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
	.notice.bad {
		box-shadow: inset 0 0 0 1.5px var(--bg-error);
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
