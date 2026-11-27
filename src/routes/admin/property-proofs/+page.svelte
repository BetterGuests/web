<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { onMount } from 'svelte';
	import { isSignedIn, failureOf } from '#lib/api/api.ts';
	import {
		decideProof,
		documentLabel,
		eraseProof,
		listApprovedProofs,
		listRejectedProofs,
		listSubmittedProofs,
		overturnProof,
		revokeProof,
		type ReviewItem
	} from '#lib/api/proofs.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { Button, Segmented, Skeleton } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';

	type Phase = 'loading' | 'auth' | 'forbidden' | 'ready' | 'error';
	type View = 'waiting' | 'approved' | 'rejected';
	type RejectedDraft = 'none' | 'overturn' | 'erase';

	const FORBIDDEN = 403;
	const REASON_LIMIT = 500;
	const NOTE_LIMIT = 1000;
	const LOADING_ROWS = [1, 2, 3, 4];
	const PREVIEWABLE_IMAGES = ['image/jpeg', 'image/png', 'image/webp'];
	const SCAN_VERDICTS: Record<string, string> = {
		match: 'Match',
		'look-closer': 'Look closer',
		'no-match': 'No match',
		'not-found': 'Name not found'
	};
	const OTHER_REASON = 'Something else';
	const REJECT_REASONS = [
		'The name does not match the host or the owner.',
		'The address does not match the listing.',
		'The document is hard to read or cut off.',
		'The document is more than 90 days old.',
		'We do not accept this kind of document for this listing.',
		OTHER_REASON
	];
	const WITHDRAW_REASONS = [
		'The host no longer owns or manages the property.',
		'The permission to list has ended.',
		'The document turned out not to be genuine.',
		'The owner asked us to stop the listing.',
		OTHER_REASON
	];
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
	let view = $state<View>('waiting');
	let waiting = $state<ReviewItem[]>([]);
	let approved = $state<ReviewItem[]>([]);
	let rejected = $state<ReviewItem[]>([]);
	let rejectedDraft = $state<RejectedDraft>('none');
	let note = $state('');
	let selectedId = $state<string | null>(null);
	let busy = $state(false);
	let rejecting = $state(false);
	let pickedReason = $state('');
	let reason = $state('');
	let error = $state('');
	let notice = $state('');
	let failure = $state<unknown>(null);

	const items = $derived(view === 'waiting' ? waiting : view === 'approved' ? approved : rejected);
	const reasonOptions = $derived(view === 'approved' ? WITHDRAW_REASONS : REJECT_REASONS);
	const writtenReason = $derived(pickedReason === OTHER_REASON ? reason.trim() : pickedReason);
	const selected = $derived(items.find((item) => item.id === selectedId) ?? items[0]);
	const position = $derived(selected ? items.indexOf(selected) + 1 : 0);
	const expectedName = $derived(selected?.ownerName ?? selected?.idName ?? '');
	const oldestWaiting = $derived(waiting.at(0)?.createdAt);
	const viewOptions = $derived([
		{ value: 'waiting', label: 'Waiting', count: waiting.length },
		{ value: 'approved', label: 'Approved', count: approved.length },
		{ value: 'rejected', label: 'Rejected', count: rejected.length }
	]);

	function fetchAll() {
		return Promise.all([listSubmittedProofs(), listApprovedProofs(), listRejectedProofs()]);
	}

	async function load() {
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			[waiting, approved, rejected] = await fetchAll();
			phase = 'ready';
		} catch (problem) {
			failure = problem;
			phase = failureOf(problem).status === FORBIDDEN ? 'forbidden' : 'error';
		}
	}

	async function refreshQuietly() {
		try {
			[waiting, approved, rejected] = await fetchAll();
		} catch {
			return;
		}
	}

	function resetDraft() {
		rejecting = false;
		pickedReason = '';
		reason = '';
		error = '';
		rejectedDraft = 'none';
		note = '';
	}

	function pick(item: ReviewItem) {
		if (item.id === selected?.id) return;
		selectedId = item.id;
		resetDraft();
	}

	function switchView(next: string) {
		view = next === 'approved' || next === 'rejected' ? next : 'waiting';
		selectedId = null;
		notice = '';
		resetDraft();
	}

	function nextAfter(item: ReviewItem): string | null {
		const index = items.indexOf(item);
		return (items[index + 1] ?? items[index - 1])?.id ?? null;
	}

	async function settle(item: ReviewItem, action: () => Promise<void>, done: string) {
		if (busy) return;
		busy = true;
		error = '';
		const following = nextAfter(item);
		try {
			await action();
			notice = done;
			selectedId = following;
			resetDraft();
		} catch (problem) {
			error = failureOf(problem).message || 'That did not go through.';
		} finally {
			await refreshQuietly();
			busy = false;
		}
	}

	function approve(item: ReviewItem) {
		void settle(
			item,
			() => decideProof(item.id, 'approve'),
			`Approved ${item.listingTitle}. The host can publish now.`
		);
	}

	function reject(item: ReviewItem) {
		const written = writtenReason;
		if (!written) {
			error = pickedReason === OTHER_REASON ? 'Tell the host why.' : 'Pick a reason.';
			return;
		}
		void settle(
			item,
			() =>
				view === 'approved'
					? revokeProof(item.id, written)
					: decideProof(item.id, 'reject', written),
			view === 'approved'
				? `Withdrawn. ${item.listingTitle} stops taking bookings until new proof is approved.`
				: `Rejected ${item.listingTitle}. The host can send a new document.`
		);
	}

	function overturn(item: ReviewItem) {
		const written = note.trim();
		if (!written) {
			error = 'Write why.';
			return;
		}
		void settle(
			item,
			() => overturnProof(item.id, written),
			`Approved ${item.listingTitle}. The host can publish now.`
		);
	}

	function erase(item: ReviewItem) {
		void settle(item, () => eraseProof(item.id), `Deleting the document for ${item.listingTitle}.`);
	}

	function queueMeta(item: ReviewItem): string {
		if (view === 'waiting' || !item.reviewedAt) return `waiting ${waitedFor(item.createdAt)}`;
		if (view === 'approved') {
			const how = item.overturnNote
				? 'approved after rejection'
				: item.autoApproved
					? 'approved automatically'
					: 'approved';
			return `${how} ${formatDate(item.reviewedAt)}`;
		}
		if (item.erasing || !item.documentUrl) return `deleted · ${formatDate(item.reviewedAt)}`;
		return `${item.withdrawn ? 'withdrawn' : 'rejected'} ${formatDate(item.reviewedAt)}`;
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

	function waitedFor(value: string): string {
		const minutes = Math.max(1, Math.round((Date.now() - Date.parse(value)) / 60_000));
		if (minutes < 60) return `${minutes} min`;
		const hours = Math.round(minutes / 60);
		if (hours < 48) return `${hours} h`;
		return `${Math.round(hours / 24)} days`;
	}

	function previewKind(item: ReviewItem): 'image' | 'pdf' | 'none' {
		if (!item.documentUrl) return 'none';
		if (PREVIEWABLE_IMAGES.includes(item.contentType)) return 'image';
		return item.contentType === 'application/pdf' ? 'pdf' : 'none';
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<DashboardPage title="Verify homeowners" area="Admin" tabs={ADMIN_TABS}>
	<div class="content proof-review">
		{#if phase === 'loading'}
			<div class="bg-state-fill workspace" aria-busy="true" aria-label="Loading documents">
				<ul class="queue" aria-hidden="true">
					{#each LOADING_ROWS as row (row)}
						<li class="queue-skeleton">
							<Skeleton width="84px" height="84px" radius="14px" />
							<div class="skeleton-lines">
								<Skeleton width="70%" height="16px" radius="6px" />
								<Skeleton width="90%" height="13px" radius="6px" />
								<Skeleton width="50%" height="13px" radius="6px" />
							</div>
						</li>
					{/each}
				</ul>
				<div class="compare">
					<Skeleton height="100%" radius="22px" />
				</div>
			</div>
		{:else if phase === 'auth'}
			<p class="lede">Log in to review documents.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'forbidden'}
			<p class="lede" role="alert">This page is only for the Better Guests team.</p>
		{:else if phase === 'error'}
			<ProblemScreen error={failure} onretry={load} />
		{:else}
			<dl class="stats">
				<div class="stat">
					<dt>Waiting</dt>
					<dd>{waiting.length}</dd>
				</div>
				<div class="stat">
					<dt>Oldest waiting</dt>
					<dd>{oldestWaiting ? waitedFor(oldestWaiting) : '—'}</dd>
				</div>
				<div class="stat">
					<dt>Approved</dt>
					<dd>{approved.length}</dd>
				</div>
				<div class="stat">
					<dt>Rejected</dt>
					<dd>{rejected.length}</dd>
				</div>
			</dl>

			<div class="toolbar">
				<Segmented
					options={viewOptions}
					value={view}
					label="Documents"
					mode="radio"
					fullWidth={false}
					onchange={switchView}
				/>
				{#if notice}<p class="notice" role="status">{notice}</p>{/if}
			</div>

			{#if items.length === 0 || !selected}
				<ProfileEmpty
					image={view === 'approved' ? '/icons/house.webp' : '/icons/document.webp'}
					title={view === 'approved'
						? 'Nothing approved yet'
						: view === 'rejected'
							? 'Nothing rejected'
							: 'No documents waiting'}
					message={view === 'approved'
						? 'Documents you approve show up here so you can withdraw them later.'
						: view === 'rejected'
							? 'Rejected documents stay here for 30 days.'
							: 'Ownership and permission documents hosts send show up here.'}
				/>
			{:else}
				<div class="workspace">
					<ol
						class="queue"
						aria-label={view === 'approved'
							? 'Approved documents'
							: view === 'rejected'
								? 'Rejected documents'
								: 'Waiting documents'}
					>
						{#each items as item (item.id)}
							<li>
								<button
									type="button"
									class="queue-item"
									class:current={item.id === selected.id}
									aria-current={item.id === selected.id ? 'true' : undefined}
									onclick={() => {
										pick(item);
									}}
								>
									{#if item.coverPhotoUrl}
										<img class="cover" src={item.coverPhotoUrl} alt="" loading="lazy" />
									{:else}
										<span class="cover missing" aria-hidden="true"></span>
									{/if}
									<span class="queue-text">
										<span class="queue-title">{item.listingTitle}</span>
										<span class="queue-address">{item.address}</span>
										<span class="queue-meta">
											{documentLabel(item.documentType)} · {queueMeta(item)}
										</span>
									</span>
								</button>
							</li>
						{/each}
					</ol>

					<section class="compare" aria-labelledby="compare-title">
						<header class="compare-head">
							{#if selected.coverPhotoUrl}
								<img class="hero" src={selected.coverPhotoUrl} alt="" />
							{/if}
							<div class="compare-heading">
								<p class="eyebrow">{position} of {items.length}</p>
								<h2 id="compare-title">{selected.listingTitle}</h2>
								<p class="sub">
									{selected.hostName ? `${selected.hostName} · ` : ''}{documentLabel(
										selected.documentType
									)}{selected.sizeBytes ? ` · ${formatSize(selected.sizeBytes)}` : ''} · sent
									{formatDate(selected.createdAt)}
								</p>
							</div>
						</header>

						<div class="panes">
							<div class="pane document">
								<div class="pane-head">
									<h3>Document</h3>
									{#if selected.documentUrl}
										<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
										<a href={selected.documentUrl} target="_blank" rel="noopener noreferrer">
											Open full size
										</a>
									{/if}
								</div>
								{#key selected.id}
									{#if previewKind(selected) === 'image'}
										<img class="preview" src={selected.documentUrl} alt="The host's document" />
									{:else if previewKind(selected) === 'pdf'}
										<iframe class="preview" src={selected.documentUrl} title="The host's document"
										></iframe>
									{:else if selected.documentUrl}
										<p class="preview empty">This file type has no preview. Open it full size.</p>
									{:else if view === 'rejected'}
										<p class="preview empty">Document deleted</p>
									{:else}
										<p class="preview empty" role="alert">
											The document link is unavailable. Refresh to retry.
										</p>
									{/if}
								{/key}
								<p class="hint">Links work for 5 minutes. Refresh the page for new ones.</p>
								{#each selected.attachments as attachment (attachment.label)}
									{#if attachment.url}
										<!-- eslint-disable svelte/no-navigation-without-resolve -->
										<a
											class="attachment"
											href={attachment.url}
											target="_blank"
											rel="noopener noreferrer"
										>
											{attachment.label}
										</a>
										<!-- eslint-enable svelte/no-navigation-without-resolve -->
									{:else}
										<p class="hint">{attachment.label}: no longer available.</p>
									{/if}
								{/each}
							</div>

							<div class="pane check">
								<h3>Check against</h3>
								<div class="diff" role="table" aria-label="What the document must show">
									{#if view === 'rejected' && selected.rejectionReason}
										<div class="diff-row" role="row">
											<span class="diff-label" role="rowheader">
												{selected.withdrawn ? 'Withdrawn for' : 'Rejected for'}
											</span>
											<span class="diff-value" role="cell">{selected.rejectionReason}</span>
										</div>
									{/if}
									{#if view === 'approved' && selected.overturnNote}
										<div class="diff-row" role="row">
											<span class="diff-label" role="rowheader">Approved after rejection</span>
											<span class="diff-value" role="cell">{selected.overturnNote}</span>
										</div>
									{/if}
									<div class="diff-row" role="row">
										<span class="diff-label" role="rowheader">
											{selected.ownerName ? 'Owner named by host' : 'Name on ID'}
										</span>
										<span class="diff-value" role="cell">
											{expectedName || 'No name on file. Do not assume it matches.'}
										</span>
									</div>
									{#if selected.scan}
										<div class="diff-row" role="row">
											<span class="diff-label" role="rowheader">Scanner read</span>
											<span class="diff-value" role="cell">
												{#if selected.scan.error}
													<span class="scan-note">Could not read it: {selected.scan.error}</span>
												{:else}
													{selected.scan.foundName ?? '—'}
													<span class="verdict {selected.scan.nameVerdict}">
														{SCAN_VERDICTS[selected.scan.nameVerdict] ?? selected.scan.nameVerdict}
													</span>
												{/if}
											</span>
										</div>
									{/if}
									{#if selected.ownerName && selected.idName}
										<div class="diff-row" role="row">
											<span class="diff-label" role="rowheader">Host's name on ID</span>
											<span class="diff-value" role="cell">{selected.idName}</span>
										</div>
									{/if}
									<div class="diff-row" role="row">
										<span class="diff-label" role="rowheader">Address on listing</span>
										<span class="diff-value" role="cell">
											{selected.address}
											{#if selected.scan && !selected.scan.error}
												<span class="scan-note">
													{selected.scan.addressMatched
														? 'The scanner found this address on the document.'
														: 'The scanner did not find this address. Check by eye.'}
												</span>
											{/if}
										</span>
									</div>
									<div class="diff-row" role="row">
										<span class="diff-label" role="rowheader">Host says</span>
										<span class="diff-value" role="cell">{selected.relationshipLabel}</span>
									</div>
									{#if selected.ownerContact}
										<div class="diff-row" role="row">
											<span class="diff-label" role="rowheader">Owner contact</span>
											<span class="diff-value" role="cell">
												{selected.ownerContact}. Confirm with them.
											</span>
										</div>
									{/if}
									{#if selected.expiresOn}
										<div class="diff-row" role="row">
											<span class="diff-label" role="rowheader">Permission ends</span>
											<span class="diff-value" role="cell">{selected.expiresOn}</span>
										</div>
									{/if}
								</div>

								<details class="rules">
									<summary>How to match names</summary>
									<dl>
										{#each NAME_RULES as rule (rule.result)}
											<dt>{rule.result}</dt>
											<dd>{rule.when}</dd>
										{/each}
									</dl>
								</details>

								{#if view === 'approved' && selected.autoApproved}
									<p class="note" role="note">
										Approved automatically. The name, address and date on the bill matched. Check
										the document and withdraw the approval if it is wrong.
									</p>
								{/if}
								{#if selected.ownListing}
									<p class="note" role="note">This is your listing.</p>
								{/if}
								{#if view === 'rejected' && rejectedDraft === 'overturn'}
									<label class="field">
										<span>Why approve</span>
										<textarea rows="3" maxlength={NOTE_LIMIT} bind:value={note}></textarea>
									</label>
								{/if}
								{#if view === 'rejected' && rejectedDraft === 'erase'}
									<p class="hint">Deletes the document and its attachments. Can't be undone.</p>
								{/if}
								{#if rejecting}
									<fieldset class="reasons">
										<legend>Reason the host will see</legend>
										<div class="reason-picks">
											{#each reasonOptions as option (option)}
												<label class="reason-pick">
													<input
														type="radio"
														name="reason"
														value={option}
														bind:group={pickedReason}
													/>
													<span>{option}</span>
												</label>
											{/each}
										</div>
									</fieldset>
									{#if pickedReason === OTHER_REASON}
										<label class="field">
											<span>Write the reason</span>
											<textarea
												rows="3"
												maxlength={REASON_LIMIT}
												bind:value={reason}
												placeholder="The name on the bill does not match the host."></textarea>
										</label>
									{/if}
								{/if}
								{#if error}<p class="error" role="alert">{error}</p>{/if}

								<div class="actions">
									{#if view === 'rejected'}
										{#if selected.erasing || !selected.documentUrl}
											<p class="hint">Nothing left to act on.</p>
										{:else if rejectedDraft === 'overturn'}
											<Button
												size="md"
												fullWidth
												loading={busy}
												onclick={() => {
													overturn(selected);
												}}
											>
												Approve
											</Button>
											<Button
												size="md"
												variant="ghost"
												fullWidth
												disabled={busy}
												onclick={resetDraft}
											>
												Cancel
											</Button>
										{:else if rejectedDraft === 'erase'}
											<Button
												size="md"
												variant="danger"
												fullWidth
												loading={busy}
												onclick={() => {
													erase(selected);
												}}
											>
												Delete document
											</Button>
											<Button
												size="md"
												variant="ghost"
												fullWidth
												disabled={busy}
												onclick={resetDraft}
											>
												Cancel
											</Button>
										{:else}
											<Button
												size="md"
												variant="secondary"
												fullWidth
												onclick={() => (rejectedDraft = 'overturn')}
											>
												Approve…
											</Button>
											<Button
												size="md"
												variant="danger"
												fullWidth
												onclick={() => (rejectedDraft = 'erase')}
											>
												Delete
											</Button>
										{/if}
									{:else if rejecting}
										<Button
											variant="danger"
											size="md"
											fullWidth
											loading={busy}
											onclick={() => {
												reject(selected);
											}}
										>
											{view === 'approved' ? 'Withdraw approval' : 'Send rejection'}
										</Button>
										<Button
											size="md"
											variant="ghost"
											fullWidth
											disabled={busy}
											onclick={() => (rejecting = false)}
										>
											Cancel
										</Button>
									{:else if view === 'approved'}
										<Button size="md" variant="danger" fullWidth onclick={() => (rejecting = true)}>
											Withdraw
										</Button>
									{:else}
										<Button
											size="md"
											fullWidth
											loading={busy}
											onclick={() => {
												approve(selected);
											}}
										>
											Approve
										</Button>
										<Button
											size="md"
											variant="danger"
											fullWidth
											disabled={busy}
											onclick={() => (rejecting = true)}
										>
											Reject
										</Button>
									{/if}
								</div>
							</div>
						</div>
					</section>
				</div>
			{/if}
		{/if}
	</div>
</DashboardPage>

<style>
	:global(html:has(.proof-review)) {
		scrollbar-width: none;
	}
	:global(html:has(.proof-review)::-webkit-scrollbar) {
		display: none;
	}
	.content {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 200px));
		gap: 12px;
		margin: 0;
	}
	.stat {
		padding: 14px 16px;
		border-radius: var(--bg-radius-card, 18px);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.stat dt {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.stat dd {
		margin: 4px 0 0;
		font-size: 28px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 16px;
	}
	.notice {
		margin: 0;
		color: var(--bg-accent);
		font-size: 14px;
	}
	.workspace {
		display: grid;
		grid-template-columns: minmax(280px, 360px) minmax(0, 1fr);
		flex: 1 1 auto;
		gap: 16px;
		min-height: 560px;
	}
	.queue {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.queue-item {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		padding: 8px;
		border: 1px solid transparent;
		border-radius: 18px;
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: border-color var(--bg-hover-time, 150ms) var(--bg-hover-ease, ease-out);
	}
	.queue-item:hover {
		border-color: var(--bg-hairline);
	}
	.queue-item.current {
		border-color: var(--bg-accent);
	}
	.queue-item:focus-visible {
		outline: 2px solid var(--bg-focus, var(--bg-accent));
		outline-offset: 2px;
	}
	.cover {
		flex: 0 0 auto;
		width: 84px;
		height: 84px;
		border-radius: 14px;
		object-fit: cover;
	}
	.cover.missing {
		background: var(--bg-sunken);
	}
	.queue-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.queue-title,
	.queue-address,
	.queue-meta {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.queue-title {
		font-size: 16px;
		font-weight: 600;
	}
	.queue-address,
	.queue-meta {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.queue-meta {
		color: var(--bg-ink-3);
	}
	.queue-skeleton {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 8px;
	}
	.skeleton-lines {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8px;
	}
	.compare {
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.compare-head {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 16px 18px;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.hero {
		flex: 0 0 auto;
		width: 112px;
		height: 72px;
		border-radius: 12px;
		object-fit: cover;
	}
	.compare-heading {
		min-width: 0;
	}
	.eyebrow {
		margin: 0;
		color: var(--bg-ink-3);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}
	.compare-heading h2 {
		margin: 2px 0;
		font-size: 22px;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.sub {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.panes {
		display: grid;
		flex: 1;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		min-height: 0;
	}
	.pane {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
		padding: 18px;
	}
	.document {
		border-right: 1px solid var(--bg-hairline);
	}
	.pane h3 {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 600;
		letter-spacing: 0.02em;
		text-transform: uppercase;
	}
	.pane-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
	}
	.pane-head a,
	.attachment {
		color: var(--bg-accent);
		font-size: 14px;
		font-weight: 600;
		text-decoration: none;
	}
	.pane-head a:hover,
	.attachment:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.preview {
		width: 100%;
		height: 440px;
		margin: 0;
		border: 0;
		border-radius: 14px;
		background: var(--bg-sunken);
		object-fit: contain;
	}
	.preview.empty {
		display: grid;
		place-items: center;
		padding: 24px;
		color: var(--bg-ink-2);
		font-size: 14px;
		text-align: center;
	}
	.hint {
		margin: 0;
		color: var(--bg-ink-3);
		font-size: 12px;
	}
	.diff {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border: 1px solid var(--bg-hairline);
		border-radius: 14px;
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 13px;
	}
	.diff-row {
		display: grid;
		grid-template-columns: minmax(110px, 150px) minmax(0, 1fr);
		align-items: baseline;
		gap: 8px;
		padding: 9px 12px;
		border-top: 1px solid var(--bg-hairline);
	}
	.diff-row:first-child {
		border-top: 0;
	}
	.diff-label {
		color: var(--bg-ink-2);
	}
	.diff-value {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
		color: var(--bg-ink);
		overflow-wrap: anywhere;
	}
	.scan-note {
		color: var(--bg-ink-3);
		font-family: var(--bg-sans, inherit);
		font-size: 12px;
	}
	.verdict {
		font-weight: 600;
	}
	.verdict.match {
		color: var(--bg-verified, #23a55a);
	}
	.verdict.look-closer,
	.verdict.not-found {
		color: #e8b04a;
	}
	.verdict.no-match {
		color: var(--bg-error, #e5484d);
	}
	.rules {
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
	.reasons {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	.reasons legend {
		margin-bottom: 8px;
		padding: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.reason-picks {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.reason-pick {
		position: relative;
		cursor: pointer;
	}
	.reason-pick input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.reason-pick span {
		display: inline-block;
		padding: 7px 12px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-pill, 999px);
		color: var(--bg-ink);
		font-size: 13px;
		line-height: 1.3;
		transition:
			border-color var(--bg-hover-time, 150ms) var(--bg-hover-ease, ease-out),
			background-color var(--bg-hover-time, 150ms) var(--bg-hover-ease, ease-out);
	}
	.reason-pick:hover span {
		border-color: var(--bg-ink-3);
	}
	.reason-pick input:checked + span {
		border-color: var(--bg-error, #e5484d);
		background: color-mix(in srgb, var(--bg-error, #e5484d) 14%, transparent);
	}
	.reason-pick input:focus-visible + span {
		outline: 2px solid var(--bg-focus, var(--bg-accent));
		outline-offset: 2px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		color: var(--bg-ink-2);
		font-size: 13px;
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
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
		gap: 8px;
		margin-top: auto;
		padding-top: 8px;
	}
	.note {
		margin: 0;
		padding: 14px 16px;
		border-radius: 14px;
		background: var(--bg-sunken);
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.error {
		margin: 0;
		color: var(--bg-error, #b3261e);
		font-size: 14px;
	}
	@media (min-width: 861px) {
		:global(.shell:has(.proof-review)) {
			height: 100dvh;
			overflow: hidden;
		}
		:global(.shell:has(.proof-review) .body) {
			min-height: 0;
			padding-bottom: 24px;
		}
		.content,
		.workspace {
			min-height: 0;
		}
		.queue,
		.panes {
			overflow-y: auto;
			scrollbar-width: none;
		}
		.queue::-webkit-scrollbar,
		.panes::-webkit-scrollbar {
			display: none;
		}
		.queue {
			min-height: 0;
			padding: 2px;
		}
		.actions {
			position: sticky;
			bottom: 0;
			margin-inline: -18px;
			margin-bottom: -18px;
			padding: 12px 18px 18px;
			border-top: 1px solid var(--bg-hairline);
			background: var(--bg-card);
		}
	}
	@media (max-width: 1100px) {
		.panes {
			grid-template-columns: minmax(0, 1fr);
		}
		.document {
			border-right: 0;
			border-bottom: 1px solid var(--bg-hairline);
		}
	}
	@media (max-width: 860px) {
		.workspace {
			grid-template-columns: minmax(0, 1fr);
		}
		.queue {
			flex-direction: row;
			overflow-x: auto;
			scrollbar-width: none;
			scroll-snap-type: x proximity;
		}
		.queue::-webkit-scrollbar {
			display: none;
		}
		.queue li {
			flex: 0 0 min(300px, 82vw);
			scroll-snap-align: start;
		}
		.stats {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
