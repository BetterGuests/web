<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { isSignedIn, failureOf } from '#lib/api/api.ts';
	import {
		ACCEPTED_TYPES,
		DOCUMENT_TYPES,
		acceptedFile,
		documentLabel,
		fetchProofStatus,
		uploadProof,
		type DocumentType,
		type ProofSummary
	} from '#lib/api/proofs.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { Button, TopBar } from '#lib/brand/index.ts';

	type Phase = 'loading' | 'auth' | 'ready' | 'error';

	const listingId = $derived(page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let proof = $state<ProofSummary | null>(null);
	let documentType = $state<DocumentType>('utility_bill');
	let file = $state<File | null>(null);
	let uploading = $state(false);
	let message = $state('');

	const waiting = $derived(proof?.status === 'submitted');
	const approved = $derived(proof?.status === 'approved');

	async function load() {
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			proof = await fetchProofStatus(listingId);
			phase = 'ready';
		} catch {
			phase = 'error';
		}
	}

	function choose(event: Event) {
		const chosen = (event.currentTarget as HTMLInputElement).files?.[0] ?? null;
		message = chosen ? (acceptedFile(chosen) ?? '') : '';
		file = chosen && !message ? chosen : null;
	}

	async function send() {
		if (!file || uploading) return;
		uploading = true;
		message = '';
		try {
			proof = await uploadProof(listingId, documentType, file);
			file = null;
		} catch (error) {
			message = failureOf(error).message || 'That did not go through. Try again.';
		} finally {
			uploading = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Prove you own it · BetterGuests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="screen">
	<TopBar backHref="/hosting" title="Proof of ownership" />
	<main class="content">
		<h1 class="serif">Show us it's <em>yours.</em></h1>

		{#if phase === 'loading'}
			<p class="lede" role="status">Loading…</p>
		{:else if phase === 'auth'}
			<p class="lede">Log in to send a document.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'error'}
			<p class="lede" role="alert">We could not load this listing.</p>
			<Button onclick={load}>Try again</Button>
		{:else}
			<p class="lede">
				Send a utility bill, deed, lease, or property tax bill with your name and the listing
				address. Only the Better Guests team can see it. We keep it in case of a dispute.
			</p>

			{#if proof}
				<div class="status" role="status">
					{#if approved}
						<strong>Approved.</strong> You can publish this listing.
					{:else if waiting}
						<strong>Waiting for review.</strong>
						{documentLabel(proof.documentType)} sent. We will check it soon.
					{:else}
						<strong>Not approved.</strong>
						{proof.rejectionReason ?? 'Send a clearer document.'}
					{/if}
				</div>
			{/if}

			{#if !approved && !waiting}
				<label class="field">
					<span>Document</span>
					<select bind:value={documentType}>
						{#each DOCUMENT_TYPES as type (type.value)}
							<option value={type.value}>{type.label}</option>
						{/each}
					</select>
				</label>
				<label class="field">
					<span>File (PDF or image, up to 15 MB)</span>
					<input type="file" accept={ACCEPTED_TYPES.join(',')} onchange={choose} />
				</label>
				{#if message}<p class="error" role="alert">{message}</p>{/if}
				<Button loading={uploading} disabled={!file} onclick={send}>Send for review</Button>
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
		overflow-x: hidden;
	}
	.screen {
		box-sizing: border-box;
		width: 100%;
		max-width: 100%;
		padding: 8px var(--bg-page-x) 48px;
		overflow-x: hidden;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
		max-width: 520px;
	}
	.serif {
		margin: 4px 0 4px;
		font-family: var(--bg-serif);
		font-size: 36px;
		font-weight: 400;
		line-height: 1;
		letter-spacing: -0.03em;
	}
	em {
		color: var(--bg-accent);
		font-style: italic;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.status {
		padding: 14px 16px;
		border-radius: 18px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		font-size: 15px;
		line-height: 1.4;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 13px;
		color: var(--bg-ink-2);
	}
	select,
	input[type='file'] {
		box-sizing: border-box;
		width: 100%;
		padding: 10px 12px;
		border: 1px solid var(--bg-ink-2);
		border-radius: 12px;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
	}
	.error {
		margin: 0;
		color: var(--bg-danger, #b3261e);
		font-size: 14px;
	}
</style>
