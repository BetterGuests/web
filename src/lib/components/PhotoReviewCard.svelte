<script lang="ts">
	import { Button, TextField } from '#lib/brand/index.ts';
	import { reviewSubmission } from '#lib/cashback/cashback.ts';
	import { describeError } from '#lib/cashback/cashbackErrors.ts';
	import type { ReviewDecision } from '#lib/cashback/types.ts';

	interface Props {
		submissionId: string;
		label: string;
		meta: string;
		photoUrl: string;
		onreviewed: (decision: ReviewDecision) => void;
	}

	let { submissionId, label, meta, photoUrl, onreviewed }: Props = $props();

	const NOTE_REQUIRED = 'Tell your guest why.';

	let busy = $state<ReviewDecision | null>(null);
	let rejecting = $state(false);
	let note = $state('');
	let noteError = $state('');
	let error = $state('');
	let photoBroken = $state(false);

	async function decide(decision: ReviewDecision) {
		if (busy) return;
		const text = note.trim();
		if (decision === 'reject' && !text) {
			noteError = NOTE_REQUIRED;
			return;
		}
		busy = decision;
		error = '';
		noteError = '';
		try {
			await reviewSubmission(submissionId, decision, text);
			onreviewed(decision);
		} catch (failure) {
			error = describeError(failure);
		} finally {
			busy = null;
		}
	}
</script>

<section class="card" aria-label={label}>
	<div class="frame">
		{#if photoUrl && !photoBroken}
			<img
				src={photoUrl}
				alt="Guest photo of {label.toLowerCase()}"
				onerror={() => (photoBroken = true)}
			/>
		{:else}
			<span class="nophoto">Photo preview is not available.</span>
		{/if}
	</div>
	<div class="body">
		<h2>{label}</h2>
		<p class="meta">{meta}</p>

		{#if rejecting}
			<form
				class="note"
				onsubmit={(event) => {
					event.preventDefault();
					void decide('reject');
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
					<Button variant="danger" type="submit" size="md" loading={busy === 'reject'}
						>Reject photo</Button
					>
					<Button variant="ghost" size="sm" disabled={!!busy} onclick={() => (rejecting = false)}
						>Cancel</Button
					>
				</div>
			</form>
		{:else}
			<div class="actions">
				<Button
					size="md"
					loading={busy === 'approve'}
					disabled={!!busy}
					onclick={() => decide('approve')}>Approve</Button
				>
				<Button
					size="md"
					variant="secondary"
					disabled={!!busy}
					onclick={() => {
						rejecting = true;
						note = '';
						noteError = '';
					}}>Reject</Button
				>
			</div>
		{/if}
		{#if error}<p class="error" role="alert">{error}</p>{/if}
	</div>
</section>

<style>
	.card {
		overflow: hidden;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.frame {
		display: grid;
		place-items: center;
		aspect-ratio: 4 / 3;
		background: var(--bg-sunken);
	}
	.frame img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.nophoto {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 14px 16px 16px;
	}
	h2 {
		margin: 0;
		font-size: 18px;
		font-weight: 500;
		letter-spacing: -0.02em;
	}
	.meta {
		margin: -6px 0 0;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.note {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 13px;
	}
</style>
