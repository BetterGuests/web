<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import ManualChecks from '#lib/components/identity/ManualChecks.svelte';
	import { onDestroy, onMount } from 'svelte';
	import { BrandLoader, Button, TopBar } from '#lib/brand/index.ts';
	import { failureOf } from '#lib/api/api.ts';
	import { decide, reviewItem, reviewPhoto, reviewQueue } from '#lib/identity/api.ts';
	import { faceSummary } from '#lib/identity/face.ts';
	import { DOCUMENT_LABELS, SIDE_NAMES } from '#lib/identity/flow.ts';
	import type { IdSession, ReviewItem } from '#lib/identity/types.ts';

	const REASON_LABELS: Record<string, string> = {
		barcode_unreadable: 'Barcode couldn’t be read',
		mrz_unreadable: 'Passport lines couldn’t be read',
		mrz_check_failed: 'Passport check digits didn’t match',
		document_expired: 'Document looks expired',
		fields_inconsistent: 'Barcode details don’t fit together',
		quality_low: 'Blurry, glare or dark photo',
		processing_error: 'Automatic check failed; review by eye',
		unsupported_document: 'Unsupported document',
		under_age: 'Birth date on the ID is under 18',
		name_mismatch: 'Name on the ID doesn’t match the account name',
		name_missing: 'Account has no first and last name'
	};
	const REJECT_REASONS = [
		['unreadable', 'Unreadable'],
		['expired', 'Expired'],
		['mismatch', 'Details don’t match'],
		['suspected_tampering', 'Suspected tampering'],
		['unsupported_document', 'Unsupported document']
	] as const;

	let queue = $state<IdSession[] | null>(null);
	let open = $state<ReviewItem | null>(null);
	let photos = $state<Record<string, string>>({});
	let rejectReason = $state('unreadable');
	let busy = $state(false);
	let message = $state('');

	function dropPhotos() {
		for (const url of Object.values(photos)) URL.revokeObjectURL(url);
		photos = {};
	}

	onDestroy(dropPhotos);

	async function load() {
		message = '';
		try {
			queue = await reviewQueue();
		} catch (error) {
			queue = [];
			message = failureOf(error).message;
		}
	}

	onMount(load);

	async function openReview(id: string) {
		dropPhotos();
		message = '';
		try {
			open = await reviewItem(id);
		} catch (error) {
			message = failureOf(error).message;
		}
	}

	async function showPhoto(documentId: string) {
		if (!open) return;
		try {
			const blob = await reviewPhoto(open.session.id, documentId);
			photos = { ...photos, [documentId]: URL.createObjectURL(blob) };
		} catch (error) {
			message = failureOf(error).message;
		}
	}

	async function decideOpen(action: 'approve' | 'reject') {
		if (!open) return;
		busy = true;
		try {
			await decide(
				open.session.id,
				action,
				action === 'approve' ? 'document_reviewed' : rejectReason
			);
			dropPhotos();
			open = null;
			await load();
		} catch (error) {
			message = failureOf(error).message;
		} finally {
			busy = false;
		}
	}

	function close() {
		dropPhotos();
		open = null;
	}
</script>

<svelte:head>
	<title>ID reviews · BetterGuest team</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<TopBar title="ID reviews" backHref="/admin" />

<main class="page">
	<ErrorToast {message} />
	{#if !open}<ManualChecks />{/if}

	{#if open}
		<section aria-labelledby="review-title" class="review">
			<h1 id="review-title">
				{open.session.documentType ? DOCUMENT_LABELS[open.session.documentType] : 'Document'}
			</h1>
			<p>
				Issued by {open.session.issuingRegion || open.session.issuingCountry || 'unknown'}
				{#if open.session.documentExpiresMonth}· expires {open.session.documentExpiresMonth.slice(
						0,
						7
					)}{/if}
				· automatic check: {open.session.assurance.replaceAll('_', ' ')}
			</p>
			{#if open.session.reviewReasons.length}
				<ul class="reasons">
					{#each open.session.reviewReasons as reason (reason)}<li>
							{REASON_LABELS[reason] ?? reason}
						</li>{/each}
				</ul>
			{/if}
			<p class="small">
				Look for: a real document (not a screen or a printout), photo and text not altered, nothing
				covered, details matching across the sides. Don’t judge by appearance or name.
			</p>

			{#if open.faceMatch}
				<section class="face" aria-labelledby="face-title">
					<h2 id="face-title">Face comparison: a hint only</h2>
					{#each faceSummary(open.faceMatch) as line (line)}<p>{line}</p>{/each}
					<p class="small">
						Accuracy against printed ID photos is unmeasured and nothing checks that a live person
						took the selfie. Compare the photos yourself.
					</p>
				</section>
			{/if}

			<div class="photos">
				{#each open.documents as document (document.id)}
					<figure>
						{#if photos[document.id]}
							<img src={photos[document.id]} alt="{SIDE_NAMES[document.side]} photo as submitted" />
						{:else if document.deleted}
							<p>Deleted</p>
						{:else}
							<Button variant="secondary" size="sm" onclick={() => showPhoto(document.id)}
								>Show {SIDE_NAMES[document.side].toLowerCase()}</Button
							>
						{/if}
						<figcaption>
							{SIDE_NAMES[document.side]} · {document.width}×{document.height}{document.problems
								.length
								? ' · ' + document.problems.join(', ')
								: ''}
						</figcaption>
					</figure>
				{/each}
			</div>

			<div class="decision">
				<Button variant="accent" loading={busy} onclick={() => decideOpen('approve')}
					>Approve: document reviewed</Button
				>
				<label>
					Reason
					<select bind:value={rejectReason}>
						{#each REJECT_REASONS as [value, label] (value)}<option {value}>{label}</option>{/each}
					</select>
				</label>
				<Button variant="danger" loading={busy} onclick={() => decideOpen('reject')}>Reject</Button>
				<Button variant="ghost" onclick={close}>Back to queue</Button>
			</div>
		</section>
	{:else if queue === null}
		<BrandLoader />
	{:else if queue.length === 0}
		<p>No ID checks are waiting.</p>
	{:else}
		<h1>Waiting for review ({queue.length})</h1>
		<ul class="queue">
			{#each queue as item (item.id)}
				<li>
					<button type="button" onclick={() => openReview(item.id)}>
						{item.documentType ? DOCUMENT_LABELS[item.documentType] : 'Document'}
						· {item.reviewReasons.length ? `${item.reviewReasons.length} to check` : 'no flags'}
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</main>

<style>
	.page {
		display: grid;
		gap: 16px;
		max-width: 960px;
		margin: 0 auto;
		padding: 16px;
	}
	h1,
	p {
		margin: 0;
	}
	.review,
	.decision {
		display: grid;
		gap: 12px;
	}
	.photos {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		gap: 12px;
	}
	figure {
		margin: 0;
	}
	img {
		width: 100%;
		border-radius: 8px;
	}
	.face {
		display: grid;
		gap: 4px;
		padding: 12px 16px;
		border-radius: 12px;
		background: var(--bg-sunken);
	}
	h2 {
		margin: 0;
		font-size: 1rem;
	}
	.queue {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.queue button {
		width: 100%;
		padding: 12px;
		border: 1px solid var(--bg-hairline);
		border-radius: 12px;
		background: var(--bg-card);
		text-align: left;
		font: inherit;
	}
	.small {
		font-size: 0.875rem;
		color: var(--bg-sand-ink);
	}
</style>
