<script lang="ts">
	import { Button } from '#lib/brand/index.ts';
	import StarInput from '#lib/components/StarInput.svelte';
	import { REVIEW_CATEGORIES } from '#lib/trips/trips.ts';
	import { RATING_WORDS, reviewPrompts } from '#lib/trips/reviewPrompts.ts';
	import type { CategoryKey, CategoryScores, ReviewInput, TripRole } from '#lib/trips/types.ts';
	import { toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		role: TripRole;
		subjectName: string;
		placeName: string;
		showProgress?: boolean;
		onsend: (input: ReviewInput) => Promise<void>;
	}

	type Step = 'stars' | 'details' | 'words';

	const MAX_COMMENT = 4000;

	let { role, subjectName, placeName, showProgress = true, onsend }: Props = $props();

	const steps = $derived<Step[]>(
		role === 'guest' ? ['stars', 'details', 'words'] : ['stars', 'words']
	);
	let step = $state<Step>('stars');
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

	const position = $derived(steps.indexOf(step));
	const prompts = $derived(reviewPrompts(role, rating));
	const question = $derived(
		role === 'guest' ? `How was ${placeName}?` : `How was ${subjectName} as a guest?`
	);

	function next() {
		step = steps[position + 1] ?? step;
	}

	function back() {
		step = steps[position - 1] ?? step;
	}

	function addPrompt(text: string) {
		const current = comment.trim();
		comment = current ? `${current} ${text}` : text;
	}

	function chosenScores(): CategoryScores | undefined {
		const chosen = Object.entries(scores).filter(([, score]) => score > 0);
		return chosen.length ? Object.fromEntries(chosen) : undefined;
	}

	async function send() {
		if (sending || !rating || !comment.trim()) return;
		sending = true;
		problem = '';
		try {
			await onsend({
				rating,
				comment: comment.trim(),
				categories: role === 'guest' ? chosenScores() : undefined
			});
		} catch (error) {
			problem = toastMessage(error);
		} finally {
			sending = false;
		}
	}
</script>

<div class="review">
	{#if showProgress}
		<div class="dots" aria-label="Question {position + 1} of {steps.length}">
			{#each steps as s, i (s)}
				<span class:on={i <= position}></span>
			{/each}
		</div>
	{/if}

	{#if step === 'stars'}
		<h2 class="ask">{question}</h2>
		<div class="stars">
			<StarInput label="Overall rating" bind:value={rating} size={44} />
			<p class="word" aria-live="polite">{rating ? RATING_WORDS[rating - 1] : 'Tap a star'}</p>
		</div>
		<div class="actions"><Button fullWidth disabled={!rating} onclick={next}>Next</Button></div>
	{:else if step === 'details'}
		<h2 class="ask">Rate a few details</h2>
		<p class="sub">Optional. Skip any you like.</p>
		<div class="details">
			{#each REVIEW_CATEGORIES as category (category.key)}
				<StarInput label={category.label} bind:value={scores[category.key]} size={24} />
			{/each}
		</div>
		<div class="actions">
			<Button fullWidth onclick={next}>Next</Button>
			<Button variant="ghost" size="sm" onclick={back}>Back</Button>
		</div>
	{:else}
		<h2 class="ask">
			{role === 'guest' ? 'Say a few words' : `A few words about ${subjectName}`}
		</h2>
		<p class="sub">Tap to add, then make it yours.</p>
		<div class="chips">
			{#each prompts as text (text)}
				<button
					type="button"
					class="chip"
					onclick={() => {
						addPrompt(text);
					}}>{text}</button
				>
			{/each}
		</div>
		<label class="field">
			<span class="sr-only">Your review</span>
			<textarea
				bind:value={comment}
				rows="4"
				maxlength={MAX_COMMENT}
				disabled={sending}
				placeholder={role === 'guest'
					? 'What should the next guest know?'
					: 'What should other hosts know?'}></textarea>
		</label>
		<p class="note">
			You cannot edit this after sending. It shows once you both review, or after 14 days.
		</p>
		{#if problem}<p class="error" role="alert">{problem}</p>{/if}
		<div class="actions">
			<Button fullWidth loading={sending} disabled={!comment.trim()} onclick={send}>
				Send review
			</Button>
			<Button variant="ghost" size="sm" disabled={sending} onclick={back}>Back</Button>
		</div>
	{/if}
</div>

<style>
	.review {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 16px;
	}
	.actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
	}
	.dots {
		display: flex;
		gap: 6px;
	}
	.dots span {
		flex: 1;
		height: 4px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		transition: background var(--bg-card-time) var(--bg-card-ease);
	}
	.dots span.on {
		background: var(--bg-ink);
	}
	.ask {
		margin: 8px 0 0;
		font-size: 28px;
		font-weight: 500;
		line-height: 1.1;
		letter-spacing: -0.04em;
		text-wrap: balance;
	}
	.sub {
		margin: -8px 0 0;
		color: var(--bg-ink-2);
		font-size: 15px;
	}
	.stars {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		padding: 28px 0 12px;
	}
	.stars :global(legend) {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
	.word {
		min-height: 1.4em;
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
	}
	.details {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 8px 16px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.chip {
		padding: 8px 14px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		cursor: pointer;
		transition: border-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.chip:hover {
		border-color: var(--bg-secondary-border-hover);
	}
	.chip:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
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
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
