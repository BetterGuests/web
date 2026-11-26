<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { onMount } from 'svelte';
	import { isSignedIn, failureOf } from '#lib/api/api.ts';
	import {
		decideProof,
		documentLabel,
		listApprovedProofs,
		listSubmittedProofs,
		revokeProof,
		type ReviewItem
	} from '#lib/api/proofs.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';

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

	const LOADING_CARDS = [1, 2, 3];

	let phase = $state<Phase>('loading');
	let items = $state<ReviewItem[]>([]);
	let showApproved = $state(false);
	let busyId = $state<string | null>(null);
	let rejectingId = $state<string | null>(null);
	let reasons = $state<Record<string, string>>({});
	let errors = $state<Record<string, string>>({});
	let notice = $state('');

	let failure = $state<unknown>(null);

	async function load() {
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			items = await listProofs();
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = failureOf(error).status === FORBIDDEN ? 'forbidden' : 'error';
		}
	}

	function listProofs() {
		return showApproved ? listApprovedProofs() : listSubmittedProofs();
	}

	async function switchList() {
		showApproved = !showApproved;
		rejectingId = null;
		notice = '';
		phase = 'loading';
		await load();
	}

	async function refreshQuietly() {
		try {
			items = await listProofs();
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
			errors = { ...errors, [item.id]: 'Tell the host why.' };
			return;
		}
		if (busyId) return;
		busyId = item.id;
		errors = { ...errors, [item.id]: '' };
		try {
			if (showApproved) await revokeProof(item.id, reason);
			else await decideProof(item.id, 'reject', reason);
			notice = showApproved
				? `Withdrawn. ${item.listingTitle} stops taking bookings until new proof is approved.`
				: `Rejected ${item.listingTitle}. The host can send a new document.`;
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
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<DashboardPage title="Verify homeowners" area="Admin" tabs={ADMIN_TABS}>
	<div class="content">
		{#if phase === 'loading'}
			<div class="bg-state-fill loading" aria-busy="true" aria-label="Loading documents">
				<Skeleton width="min(520px, 80%)" height="16px" radius="6px" />
				<ul class="row" aria-hidden="true">
					{#each LOADING_CARDS as card (card)}
						<li class="card">
							<Skeleton width="70%" height="22px" radius="6px" />
							<Skeleton width="90%" height="14px" radius="6px" />
							<Skeleton width="55%" height="14px" radius="6px" />
							<Skeleton width="80%" height="14px" radius="6px" />
							<div class="loading-action">
								<Skeleton height="44px" radius="var(--bg-radius-pill)" />
							</div>
						</li>
					{/each}
				</ul>
			</div>
		{:else if phase === 'auth'}
			<p class="lede">Log in to review documents.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'forbidden'}
			<p class="lede" role="alert">This page is only for the Better Guests team.</p>
		{:else if phase === 'error'}
			<ProblemScreen error={failure} onretry={load} />
		{:else if items.length === 0}
			<ProfileEmpty
				image={showApproved ? '/icons/house.webp' : '/icons/document.webp'}
				title={showApproved ? 'Nothing approved yet' : 'No documents waiting'}
				message={showApproved
					? 'Documents you approve show up here so you can withdraw them later.'
					: 'Ownership and permission documents hosts send show up here.'}
				actionLabel={showApproved ? 'Show waiting documents' : 'Show approved documents'}
				onaction={switchList}
			/>
		{:else}
			<p class="lede" role="status">
				{showApproved
					? 'Approved documents. Withdraw any that no longer hold up.'
					: `${items.length} ${items.length === 1 ? 'document is' : 'documents are'} waiting. Check the name and the address match the listing.`}
			</p>
			<div class="switch">
				<Button size="md" variant="secondary" onclick={switchList}>
					{showApproved ? 'Show waiting documents' : 'Show approved documents'}
				</Button>
			</div>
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
						<p class="owner">Host says: <strong>{item.relationshipLabel}</strong></p>
						{#if item.ownerName}
							<p class="owner">
								Owner: <strong>{item.ownerName}</strong>, {item.ownerContact}. Confirm with them.
							</p>
						{/if}
						{#if item.expiresOn}<p class="meta">Permission ends {item.expiresOn}</p>{/if}
						{#if item.idName}
							<p class="owner">Name on ID: <strong>{item.idName}</strong></p>
						{:else}
							<p class="hint">No ID name on file. Do not assume the name matches.</p>
						{/if}
						<p class="meta">
							{documentLabel(item.documentType)}{item.sizeBytes
								? ` · ${formatSize(item.sizeBytes)}`
								: ''} · sent {formatDate(item.createdAt)}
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

						{#each item.attachments as attachment (attachment.label)}
							{#if attachment.url}
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
								<a class="doc" href={attachment.url} target="_blank" rel="noopener noreferrer">
									{attachment.label}
								</a>
							{:else}
								<p class="hint">{attachment.label}: no longer available.</p>
							{/if}
						{/each}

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
								<Button
									variant="danger"
									size="md"
									loading={busyId === item.id}
									onclick={() => reject(item)}
								>
									{showApproved ? 'Withdraw approval' : 'Send rejection'}
								</Button>
								<Button
									size="md"
									variant="ghost"
									disabled={busyId === item.id}
									onclick={() => (rejectingId = null)}
								>
									Cancel
								</Button>
							{:else if showApproved}
								<Button size="md" variant="danger" onclick={() => (rejectingId = item.id)}>
									Withdraw
								</Button>
							{:else}
								<Button size="md" loading={busyId === item.id} onclick={() => approve(item)}>
									Approve
								</Button>
								<Button
									size="md"
									variant="danger"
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
	</div>
</DashboardPage>

<style>
	.switch {
		display: flex;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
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
	.loading {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.loading .card {
		gap: 10px;
		min-height: 220px;
	}
	.loading-action {
		margin-top: auto;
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
