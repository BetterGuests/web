<script lang="ts">
	import { onMount } from 'svelte';
	import { isSignedIn, failureOf } from '#lib/api/api.ts';
	import {
		decideProof,
		documentLabel,
		listSubmittedProofs,
		type ReviewItem
	} from '#lib/api/proofs.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { BrandLoader, Button, TopBar } from '#lib/brand/index.ts';

	type Phase = 'loading' | 'auth' | 'forbidden' | 'ready' | 'error';

	const FORBIDDEN = 403;
	const REASON_LIMIT = 500;
	const NAME_RULES = [
		{
			result: 'Match',
			when: 'First and last name agree. A middle name or initial can be missing on either one, and someone may go by their middle name next to a first initial (J. Michael Smith).'
		},
		{
			result: 'Look closer',
			when: 'Only the middle and last name appear, the middle initial differs, or Jr and Sr differ.'
		},
		{
			result: 'No match',
			when: 'A different person is named. Reject and ask for a second document showing the link, such as a spouse, LLC or property manager.'
		}
	] as const;

	let phase = $state<Phase>('loading');
	let items = $state<ReviewItem[]>([]);
	let busyId = $state<string | null>(null);
	let rejectingId = $state<string | null>(null);
	let reasons = $state<Record<string, string>>({});
	let errors = $state<Record<string, string>>({});
	let notice = $state('');

	async function load() {
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			items = await listSubmittedProofs();
			phase = 'ready';
		} catch (error) {
			phase = failureOf(error).status === FORBIDDEN ? 'forbidden' : 'error';
		}
	}

	async function refreshQuietly() {
		try {
			items = await listSubmittedProofs();
		} catch {
			return;
		}
	}

	async function approve(item: ReviewItem) {
		if (busyId) return;
		busyId = item.id;
		errors = { ...errors, [item.id]: '' };
		try {
			await decideProof(item.id, 'approve');
			notice = `Approved ${item.listingTitle}. The host can publish now.`;
			await refreshQuietly();
		} catch (error) {
			errors = { ...errors, [item.id]: failureOf(error).message || 'That did not go through.' };
			await refreshQuietly();
		} finally {
			busyId = null;
		}
	}

	async function reject(item: ReviewItem) {
		const reason = (reasons[item.id] ?? '').trim();
		if (!reason) {
			errors = { ...errors, [item.id]: 'Tell the host why it was rejected.' };
			return;
		}
		if (busyId) return;
		busyId = item.id;
		errors = { ...errors, [item.id]: '' };
		try {
			await decideProof(item.id, 'reject', reason);
			notice = `Rejected ${item.listingTitle}. The host can send a new document.`;
			rejectingId = null;
			await refreshQuietly();
		} catch (error) {
			errors = { ...errors, [item.id]: failureOf(error).message || 'That did not go through.' };
			await refreshQuietly();
		} finally {
			busyId = null;
		}
	}

	function formatSize(bytes: number): string {
		return bytes >= 1024 * 1024
			? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
			: `${Math.max(1, Math.round(bytes / 1024))} KB`;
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
	<title>Verify homeowners · BetterGuests</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="screen">
	<TopBar backHref="/" title="Admin" />
	<main class="content">
		{#if phase !== 'loading'}
			<h1 class="serif">Prove they <em>own it.</em></h1>
		{/if}

		{#if phase === 'loading'}
			<BrandLoader />
		{:else if phase === 'auth'}
			<p class="lede">Log in to review documents.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'forbidden'}
			<p class="lede" role="alert">This page is only for the Better Guests team.</p>
		{:else if phase === 'error'}
			<p class="lede" role="alert">We could not load the documents.</p>
			<Button onclick={load}>Try again</Button>
		{:else}
			<p class="lede" role="status">
				{items.length
					? `${items.length} ${items.length === 1 ? 'document is' : 'documents are'} waiting. Check the name and the address match the listing.`
					: 'Nothing is waiting for review.'}
			</p>
			{#if notice}<p class="notice" role="status">{notice}</p>{/if}

			{#if items.length}
				<details class="rules">
					<summary>How to match names</summary>
					<dl>
						{#each NAME_RULES as rule (rule.result)}
							<dt>{rule.result}</dt>
							<dd>{rule.when}</dd>
						{/each}
					</dl>
				</details>
			{/if}

			<ul class="row">
				{#each items as item (item.id)}
					<li class="card">
						<h2 class="name">{item.listingTitle}</h2>
						<p class="address">{item.address}</p>
						{#if item.idName}
							<p class="owner">Name on ID: <strong>{item.idName}</strong></p>
						{:else}
							<p class="hint">No ID name on file. Do not assume the name matches.</p>
						{/if}
						<p class="meta">
							{documentLabel(item.documentType)} · {formatSize(item.sizeBytes)} · sent {formatDate(
								item.createdAt
							)}
						</p>
						{#if item.documentUrl}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
							<a class="doc" href={item.documentUrl} target="_blank" rel="noopener noreferrer">
								Open document
							</a>
							<p class="hint">The link works for 5 minutes. Refresh for a new one.</p>
						{:else}
							<p class="hint" role="alert">The document link is unavailable. Refresh to retry.</p>
						{/if}

						{#if rejectingId === item.id}
							<label class="field">
								<span>Reason the host will see</span>
								<textarea
									rows="3"
									maxlength={REASON_LIMIT}
									bind:value={reasons[item.id]}
									placeholder="The name on the bill does not match the host."></textarea>
							</label>
						{/if}
						{#if errors[item.id]}<p class="error" role="alert">{errors[item.id]}</p>{/if}

						<div class="actions">
							{#if rejectingId === item.id}
								<Button size="md" loading={busyId === item.id} onclick={() => reject(item)}>
									Send rejection
								</Button>
								<Button
									size="md"
									variant="ghost"
									disabled={busyId === item.id}
									onclick={() => (rejectingId = null)}
								>
									Cancel
								</Button>
							{:else}
								<Button size="md" loading={busyId === item.id} onclick={() => approve(item)}>
									Approve
								</Button>
								<Button
									size="md"
									variant="secondary"
									disabled={busyId === item.id}
									onclick={() => (rejectingId = item.id)}
								>
									Reject
								</Button>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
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
		gap: 12px;
		min-width: 0;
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
	.notice {
		margin: 0;
		color: var(--bg-accent);
		font-size: 14px;
	}
	.row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(340px, 88vw);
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
	.rules {
		max-width: 520px;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
	}
	.rules summary {
		color: var(--bg-accent);
		font-weight: 600;
		cursor: pointer;
	}
	.rules dt {
		margin-top: 8px;
		color: var(--bg-ink);
		font-weight: 600;
	}
	.rules dd {
		margin: 0;
	}
	.address {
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
	.doc {
		align-self: flex-start;
		margin-top: 6px;
		color: var(--bg-accent);
		font-size: 15px;
		font-weight: 600;
		text-underline-offset: 3px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-top: 8px;
		font-size: 13px;
		color: var(--bg-ink-2);
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 10px 12px;
		border: 1px solid var(--bg-ink-2);
		border-radius: 12px;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		resize: vertical;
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
