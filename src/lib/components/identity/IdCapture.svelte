<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Button, Segmented } from '#lib/brand/index.ts';
	import DocumentCamera from '#lib/components/identity/DocumentCamera.svelte';
	import { failureOf } from '#lib/api/api.ts';
	import { cancelSession, sessionStatus, submitSession, uploadSide } from '#lib/identity/api.ts';
	import { DOCUMENT_LABELS, photoTips, readyToSend, sidesFor } from '#lib/identity/flow.ts';
	import type { DocumentType, IdSession, Side } from '#lib/identity/types.ts';

	interface Props {
		session: IdSession;
		onsession: (session: IdSession) => void;
	}

	let { session, onsession }: Props = $props();

	const KINDS: DocumentType[] = ['drivers_license', 'state_id', 'passport'];
	let chosenKind = $state<DocumentType>('drivers_license');
	// Once a photo is in, the server fixes the document type for this check.
	const kind = $derived(session.documentType ?? chosenKind);
	let retaking = $state<Side | null>(null);
	let busy = $state(false);
	let message = $state('');
	let tips = $state<Record<string, string[]>>({});
	let previews = $state<Record<string, string>>({});

	const locked = $derived(session.documentType !== null);
	const sides = $derived(sidesFor(kind));
	const nextSide = $derived(
		retaking ?? sides.find((side) => !session.sidesUploaded.includes(side)) ?? null
	);
	const ready = $derived(readyToSend(session) && retaking === null);

	function forgetPreviews() {
		for (const url of Object.values(previews)) URL.revokeObjectURL(url);
		previews = {};
	}

	// Previews exist only in this tab's memory and are dropped when it closes.
	onDestroy(forgetPreviews);

	async function sendPhoto(side: Side, photo: Blob) {
		busy = true;
		message = '';
		try {
			const result = await uploadSide(session.id, kind, side, photo);
			if (previews[side]) URL.revokeObjectURL(previews[side]);
			previews = { ...previews, [side]: URL.createObjectURL(photo) };
			tips = { ...tips, [side]: photoTips(result.quality.problems) };
			retaking = null;
			onsession(result.session);
		} catch (error) {
			message = failureOf(error).message || 'We couldn’t send that photo. Try again.';
		} finally {
			busy = false;
		}
	}

	async function send() {
		busy = true;
		message = '';
		try {
			const result = await submitSession(session.id);
			forgetPreviews();
			onsession(result);
		} catch (error) {
			// The response may have been lost after the server accepted it.
			// Check before showing an error, so nobody is told it failed when
			// it's actually in review.
			try {
				const current = await sessionStatus(session.id);
				if (current.state === 'processing' || current.state === 'manual_review') {
					forgetPreviews();
					onsession(current);
					return;
				}
			} catch {
				// Fall through to the original error.
			}
			message = failureOf(error).message || 'We couldn’t send your ID. Try again.';
		} finally {
			busy = false;
		}
	}

	async function cancel() {
		busy = true;
		try {
			forgetPreviews();
			onsession(await cancelSession(session.id));
		} catch (error) {
			message = failureOf(error).message;
		} finally {
			busy = false;
		}
	}
</script>

<div class="flow">
	{#if !locked}
		<Segmented
			label="Which ID are you using?"
			mode="radio"
			fullWidth
			value={kind}
			options={KINDS.map((value) => ({ value, label: DOCUMENT_LABELS[value] }))}
			onchange={(value) => (chosenKind = value as DocumentType)}
		/>
	{:else}
		<p class="using">Using your {DOCUMENT_LABELS[kind].toLowerCase()}</p>
	{/if}

	<ol class="steps" aria-label="Photos needed">
		{#each sides as side (side)}
			<li class:done={session.sidesUploaded.includes(side)}>
				<span>{side === 'passport' ? 'Photo page' : side === 'front' ? 'Front' : 'Back'}</span>
				{#if session.sidesUploaded.includes(side)}
					<span class="sr-only">added</span>
				{/if}
			</li>
		{/each}
	</ol>

	{#if nextSide}
		{#key nextSide}
			<DocumentCamera
				side={nextSide}
				{busy}
				onphoto={(photo: Blob) => sendPhoto(nextSide, photo)}
			/>
		{/key}
	{/if}

	{#each sides as side (side)}
		{#if previews[side] && retaking !== side}
			<figure class="preview">
				<img
					src={previews[side]}
					alt="Your {side === 'passport' ? 'passport page' : side + ' of the ID'} photo"
				/>
				<figcaption>
					{#each tips[side] ?? [] as tip (tip)}
						<p class="tip">{tip}</p>
					{/each}
					<Button variant="link" size="sm" onclick={() => (retaking = side)} disabled={busy}
						>Retake</Button
					>
				</figcaption>
			</figure>
		{/if}
	{/each}

	{#if message}
		<p class="problem" role="alert">{message}</p>
	{/if}

	{#if ready}
		<Button variant="accent" fullWidth loading={busy} onclick={send}>Send for review</Button>
	{/if}
	<Button variant="ghost" fullWidth disabled={busy} onclick={cancel}
		>Cancel and delete photos</Button
	>
</div>

<style>
	.flow {
		display: grid;
		gap: 16px;
	}
	.using {
		margin: 0;
		font-weight: 600;
	}
	.steps {
		display: flex;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.steps li {
		flex: 1;
		padding: 8px 12px;
		border-radius: 999px;
		background: var(--bg-sunken);
		text-align: center;
	}
	.steps li.done {
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
	}
	.preview {
		display: grid;
		grid-template-columns: 96px 1fr;
		gap: 12px;
		align-items: center;
		margin: 0;
	}
	.preview img {
		width: 96px;
		border-radius: 8px;
	}
	.tip,
	.problem {
		margin: 0 0 4px;
	}
	.problem {
		color: var(--bg-error);
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
</style>
