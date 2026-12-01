<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { Button, TextField } from '#lib/brand/index.ts';
	import { reviewSubmission } from '#lib/cashback/cashback.ts';
	import { describeError } from '#lib/cashback/cashbackErrors.ts';
	import { verdictFor, type Verdict } from '#lib/trips/swipe.ts';
	import type { ReviewDecision } from '#lib/cashback/types.ts';

	interface Props {
		submissionId: string;
		label: string;
		meta: string;
		photoUrl: string;
		onreviewed: (decision: ReviewDecision) => void;
		onskip?: () => void;
	}

	let { submissionId, label, meta, photoUrl, onreviewed, onskip }: Props = $props();

	const NOTE_REQUIRED = 'Tell your guest why.';
	const DRAG_SLOP_PX = 8;
	const TILT_PER_PX = 0.04;

	let card = $state<HTMLElement>();
	let start: { x: number; y: number } | null = null;
	let offset = $state(0);
	let dragging = $state(false);

	let busy = $state<ReviewDecision | null>(null);
	let rejecting = $state(false);
	let note = $state('');
	let noteError = $state('');
	let error = $state('');
	let photoBroken = $state(false);

	const leaning = $derived<Verdict | null>(
		busy
			? busy === 'approve'
				? 'accept'
				: 'reject'
			: dragging
				? verdictFor(offset, card?.offsetWidth ?? 0)
				: null
	);

	function startRejecting() {
		rejecting = true;
		note = '';
		noteError = '';
	}

	function press(event: PointerEvent) {
		const target = event.target;
		const onControl =
			target instanceof Element && target.closest('a, button, input, textarea, label') !== null;
		if (onControl || busy || rejecting || !event.isPrimary || event.button !== 0) return;
		start = { x: event.clientX, y: event.clientY };
	}

	function move(event: PointerEvent) {
		if (!start) return;
		const across = event.clientX - start.x;
		if (!dragging) {
			if (Math.abs(across) < DRAG_SLOP_PX) return;
			if (Math.abs(across) < Math.abs(event.clientY - start.y)) {
				start = null;
				return;
			}
			dragging = true;
			card?.setPointerCapture(event.pointerId);
		}
		event.preventDefault();
		offset = across;
	}

	function release() {
		const verdict = dragging ? verdictFor(offset, card?.offsetWidth ?? 0) : null;
		cancel();
		if (verdict === 'accept') void decide('approve');
		if (verdict === 'reject') startRejecting();
	}

	function cancel() {
		start = null;
		dragging = false;
		offset = 0;
	}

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

<article
	bind:this={card}
	class="card"
	class:dragging
	class:swipeable={!rejecting}
	data-leaving={busy}
	style:transform={dragging ? `translateX(${offset}px) rotate(${offset * TILT_PER_PX}deg)` : null}
	aria-label={label}
	onpointerdown={press}
	onpointermove={move}
	onpointerup={release}
	onpointercancel={cancel}
>
	<div class="frame">
		{#if photoUrl && !photoBroken}
			<img
				src={photoUrl}
				alt="Guest photo of {label.toLowerCase()}"
				draggable="false"
				onerror={() => (photoBroken = true)}
			/>
		{:else}
			<span class="nophoto">Photo preview is not available.</span>
		{/if}
		{#if leaning}
			<span class="stamp" data-verdict={leaning} aria-hidden="true">
				{leaning === 'accept' ? 'Accept' : 'Reject'}
			</span>
		{/if}
	</div>
	<div class="body">
		<h2>{label}</h2>
		<p class="meta">{meta}</p>
		<ErrorToast message={error} />

		{#if rejecting}
			<form
				class="note"
				onsubmit={(event) => {
					event.preventDefault();
					void decide('reject');
				}}
			>
				<TextField
					label="Why are you rejecting this photo?"
					bind:value={note}
					error={noteError}
					maxlength={500}
					required
				/>
				<div class="pair">
					<Button
						variant="ghost"
						size="md"
						fullWidth
						disabled={!!busy}
						onclick={() => (rejecting = false)}>Back</Button
					>
					<Button variant="deny" type="submit" size="md" fullWidth loading={busy === 'reject'}
						>Reject photo</Button
					>
				</div>
			</form>
		{:else}
			<div class="pair">
				<Button size="md" variant="deny" fullWidth disabled={!!busy} onclick={startRejecting}
					>Reject</Button
				>
				<Button
					size="md"
					variant="approve"
					fullWidth
					loading={busy === 'approve'}
					disabled={!!busy}
					onclick={() => decide('approve')}>Accept</Button
				>
			</div>
			{#if onskip}
				<Button size="md" variant="ghost" fullWidth disabled={!!busy} onclick={onskip}>Skip</Button>
			{/if}
		{/if}
	</div>
</article>

<style>
	.card {
		overflow: hidden;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		transition:
			transform 220ms ease,
			opacity 220ms ease;
	}
	.swipeable {
		touch-action: pan-y;
		cursor: grab;
	}
	.dragging {
		cursor: grabbing;
		user-select: none;
		transition: none;
	}
	.card[data-leaving='approve'] {
		transform: translateX(40%) rotate(6deg);
		opacity: 0.5;
	}
	.card[data-leaving='reject'] {
		transform: translateX(-40%) rotate(-6deg);
		opacity: 0.5;
	}
	.frame {
		position: relative;
		display: grid;
		place-items: center;
		aspect-ratio: 4 / 5;
		max-height: 52dvh;
		width: 100%;
		background: var(--bg-sunken);
	}
	.frame img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.stamp {
		position: absolute;
		top: 16px;
		right: 16px;
		padding: 4px 14px;
		border: 2px solid currentcolor;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font-size: 15px;
		font-weight: 600;
	}
	.stamp[data-verdict='reject'] {
		color: var(--bg-error);
	}
	.nophoto {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 16px;
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: 18px;
		font-weight: 500;
		letter-spacing: -0.02em;
	}
	.meta {
		margin-top: -8px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.note {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}
	@media (prefers-reduced-motion: reduce) {
		.card {
			transition: none;
		}
	}
</style>
