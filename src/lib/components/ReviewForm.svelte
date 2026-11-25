<script lang="ts">
	import { createReview } from '#lib/api/reviews.ts';
	import { Button } from '#lib/brand/index.ts';
	import StarInput from '#lib/components/StarInput.svelte';
	import { REVIEW_CATEGORIES } from '#lib/trips/trips.ts';
	import type { CategoryKey, TripRole } from '#lib/trips/types.ts';
	import { toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		bookingId: string;
		role: TripRole;
		subjectName: string;
		onsent: () => void | Promise<void>;
	}

	const MAX_COMMENT = 4000;

	let { bookingId, role, subjectName, onsent }: Props = $props();

	let rating = $state(0);
	let comment = $state('');
	let scores = $state<Record<CategoryKey, number>>({
		cleanliness: 0,
		accuracy: 0,
		check_in: 0,
		communication: 0,
		location: 0,
		value: 0
	});
	let sending = $state(false);
	let problem = $state('');

	const ready = $derived(rating > 0 && comment.trim().length > 0);

	function chosenScores() {
		const chosen = Object.entries(scores).filter(([, score]) => score > 0);
		return chosen.length ? Object.fromEntries(chosen) : undefined;
	}

	async function send(event: SubmitEvent) {
		event.preventDefault();
		if (!ready || sending) return;
		sending = true;
		problem = '';
		try {
			await createReview({
				bookingId,
				rating,
				comment,
				categories: role === 'guest' ? chosenScores() : undefined
			});
			await onsent();
		} catch (error) {
			problem = toastMessage(error);
		} finally {
			sending = false;
		}
	}
</script>

<form class="form" onsubmit={send}>
	<StarInput label="Overall" bind:value={rating} disabled={sending} />
	{#if role === 'guest'}
		<details>
			<summary>Rate the details (optional)</summary>
			<div class="details">
				{#each REVIEW_CATEGORIES as category (category.key)}
					<StarInput
						label={category.label}
						bind:value={scores[category.key]}
						size={22}
						disabled={sending}
					/>
				{/each}
			</div>
		</details>
	{/if}
	<label class="words">
		<span>{role === 'guest' ? 'How was the stay?' : `How was ${subjectName} as a guest?`}</span>
		<textarea bind:value={comment} rows="5" maxlength={MAX_COMMENT} disabled={sending} required
		></textarea>
	</label>
	<p class="note">
		You cannot edit this after sending. It shows once you both write a review, or when the 14 days
		end.
	</p>
	{#if problem}<p class="error" role="alert">{problem}</p>{/if}
	<Button type="submit" fullWidth loading={sending} disabled={!ready}>Send review</Button>
</form>

<style>
	.form {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	summary {
		padding: 8px 0;
		font-size: 15px;
		cursor: pointer;
	}
	.details {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.words {
		display: flex;
		flex-direction: column;
		gap: 8px;
		font-size: 15px;
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 14px 16px;
		border: 0;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		resize: vertical;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	.note {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.45;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
</style>
