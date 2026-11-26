<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk/client';
	import { isSignedIn, failureOf } from '#lib/api/api.ts';
	import { fetchListingSetup, type ListingSetup } from '#lib/api/listingMedia.ts';
	import { isListingPublished, publishListing } from '#lib/api/listings.ts';
	import {
		ACCEPTED_TYPES,
		DOCUMENT_TYPES,
		acceptedFile,
		documentLabel,
		fetchProofState,
		uploadProof,
		type DocumentType,
		type ProofSummary
	} from '#lib/api/proofs.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { idCheckPath, needsIdCheck } from '#lib/auth/hostGate.ts';
	import { getVerificationStatus } from '#lib/auth/persona.ts';
	import { BrandLoader, Button } from '#lib/brand/index.ts';
	import DocumentCheck from '#lib/components/DocumentCheck.svelte';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import ListingTopBar from '#lib/components/ListingTopBar.svelte';
	import { proofFills } from '#lib/stays/listingBar.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { markHostListingPublished } from '#lib/stays/hostListings.ts';
	import { publishBlocker } from '#lib/stays/listingMedia.ts';

	type Phase = 'loading' | 'auth' | 'id' | 'ready' | 'error';

	const ctx = useClerkContext();
	const listingId = $derived(page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let proof = $state<ProofSummary | null>(null);
	let documentType = $state<DocumentType>('utility_bill');
	let file = $state<File | null>(null);
	let uploading = $state(false);
	let message = $state('');
	let published = $state(false);
	let publishing = $state(false);
	let setup = $state<ListingSetup | null>(null);
	let personaCheck = $state(false);
	let uploadInstead = $state(false);

	const usePersona = $derived(personaCheck && !uploadInstead);

	const blocker = $derived(setup ? publishBlocker(setup) : '');

	const waiting = $derived(proof?.status === 'submitted');
	const approved = $derived(proof?.status === 'approved');

	let failure = $state<unknown>(null);

	async function load() {
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			if (needsIdCheck(await getVerificationStatus())) {
				phase = 'id';
				return;
			}
			({ proof, personaCheck } = await fetchProofState(listingId));
			published = proof?.status === 'approved' && (await isListingPublished(listingId));
			if (published) rememberPublished();
			setup = await fetchListingSetup(listingId);
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	function exit() {
		void goto(resolve('/account#listings'));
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

	function showProof(result: ProofSummary) {
		proof = result;
	}

	function rememberPublished() {
		if (ctx.auth.userId) markHostListingPublished(ctx.auth.userId, listingId);
	}

	async function publish() {
		if (publishing) return;
		publishing = true;
		message = '';
		try {
			await publishListing(listingId);
			published = true;
			rememberPublished();
		} catch (error) {
			const agePath = ageConfirmationPath(error, page.url.pathname);
			if (agePath) {
				await goto(resolve(agePath));
				return;
			}
			message = failureOf(error).message || 'That did not go through. Try again.';
		} finally {
			publishing = false;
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
	<ListingTopBar onexit={exit} />
	<main class="content">
		{#if phase !== 'error' && phase !== 'loading'}
			<h1>{phase === 'id' ? 'First, verify your ID' : 'Show us it’s yours'}</h1>
		{/if}

		{#if phase === 'loading'}
			<BrandLoader />
		{:else if phase === 'auth'}
			<p class="lede">Log in to send a document.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'id'}
			<p class="lede">
				We match the name on your ownership document to your ID, so a current ID check comes first.
				It lasts a year. Your listing draft is saved.
			</p>
			<Button href={resolve(idCheckPath(page.url.pathname))}>Verify my ID</Button>
			<Button
				variant="secondary"
				href={resolve('/hosting/listings/[listingId]/photos', { listingId })}
			>
				Add photos and price first
			</Button>
		{:else if phase === 'error'}
			<ProblemScreen error={failure} onretry={load} />
		{:else}
			<p class="lede">
				Send a utility bill, deed, lease, or property tax bill with your name and the listing
				address. Deeds and recent tax bills can be approved right away. Our team reads utility bills
				and leases. {usePersona
					? 'Persona, our verification partner, checks and holds it, and the Better Guests team can see it there.'
					: 'Only the Better Guests team can see it. We delete it soon after a rejection, or 90 days after approval.'}
			</p>

			{#if proof}
				<div class="status" role="status">
					{#if published}
						<strong>Published.</strong> Guests can see this listing.
					{:else if approved}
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

			{#if published}
				<Button href={resolve('/stays/[id]', { id: listingId })}>View listing</Button>
			{:else if approved}
				{#if blocker}<p class="lede">{blocker}</p>{/if}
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
				{#if usePersona}
					<DocumentCheck
						{listingId}
						{documentType}
						previousProofId={proof?.id}
						onresult={showProof}
					/>
					<Button variant="ghost" size="md" onclick={() => (uploadInstead = true)}>
						Upload it for manual review instead
					</Button>
				{:else}
					<label class="field">
						<span>File (PDF or image, up to 15 MB)</span>
						<input type="file" accept={ACCEPTED_TYPES.join(',')} onchange={choose} />
					</label>
					{#if message}<p class="error" role="alert">{message}</p>{/if}
					<Button loading={uploading} disabled={!file} onclick={send}>Send for review</Button>
				{/if}
			{/if}
		{/if}
	</main>

	{#if phase === 'ready'}
		<div class="dock">
			<ListingStepBar
				fills={proofFills(!blocker, proof?.status ?? null, published)}
				label="Prove and publish"
			>
				{#snippet note()}
					{#if approved && message}<p class="error" role="alert">{message}</p>{/if}
				{/snippet}
				{#snippet back()}
					<Button
						variant="ghost"
						size="md"
						href={published
							? resolve('/hosting/listings/[listingId]/photos', { listingId })
							: resolve('/hosting/listings/[listingId]/price', { listingId })}
					>
						{published ? 'Edit photos and price' : 'Back'}
					</Button>
				{/snippet}
				{#if published}
					<Button variant="leather" size="md" href={resolve('/stays/[id]', { id: listingId })}
						>View listing</Button
					>
				{:else if approved}
					<Button
						variant="leather"
						size="md"
						loading={publishing}
						disabled={!!blocker}
						onclick={publish}
					>
						Publish listing
					</Button>
				{/if}
			</ListingStepBar>
		</div>
	{/if}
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
		display: flex;
		flex-direction: column;
		min-height: 100dvh;
		padding: 0 var(--bg-page-x);
		overflow-x: clip;
	}
	.screen :global(.listing-bar) {
		margin-inline: calc(-1 * var(--bg-page-x));
		width: auto;
		align-self: stretch;
	}
	.content:has(:global(.state)),
	.content:has(:global(.loader)) {
		flex: 1;
		justify-content: center;
	}
	.dock {
		position: sticky;
		bottom: 0;
		margin: auto calc(-1 * var(--bg-page-x)) 0;
		padding-top: 24px;
	}
	.content {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
		box-sizing: border-box;
		width: min(100%, 520px);
		margin: 0 auto;
	}
	h1 {
		margin: 4px 0;
		font-family: var(--bg-sans);
		font-size: clamp(26px, 5vw, 36px);
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.05;
		text-align: center;
		text-wrap: balance;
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
