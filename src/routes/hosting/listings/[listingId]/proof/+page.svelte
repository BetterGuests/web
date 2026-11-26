<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk/client';
	import { isSignedIn, failureOf } from '#lib/api/api.ts';
	import {
		fetchListingSetup,
		removeListingPhoto,
		type ListingSetup
	} from '#lib/api/listingMedia.ts';
	import { isListingPublished, publishListing } from '#lib/api/listings.ts';
	import { documentLabel, fetchProofStatus, type ProofSummary } from '#lib/api/proofs.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { idCheckPath, needsIdCheck } from '#lib/auth/hostGate.ts';
	import { getVerificationStatus } from '#lib/auth/persona.ts';
	import { BrandLoader, Button } from '#lib/brand/index.ts';
	import AuthorityForm from '#lib/components/AuthorityForm.svelte';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import ListingTopBar from '#lib/components/ListingTopBar.svelte';
	import { proofFills } from '#lib/stays/listingBar.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { markHostListingPublished } from '#lib/stays/hostListings.ts';
	import { publishBlocker, refusedPhotos } from '#lib/stays/listingMedia.ts';

	type Phase = 'loading' | 'auth' | 'id' | 'ready' | 'error';

	const ctx = useClerkContext();
	const listingId = $derived(page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let proof = $state<ProofSummary | null>(null);
	let message = $state('');
	let published = $state(false);
	let publishing = $state(false);
	let setup = $state<ListingSetup | null>(null);

	const blocker = $derived(setup ? publishBlocker(setup) : '');
	const refused = $derived(setup ? refusedPhotos(setup.photos) : []);
	let removing = $state('');
	let photoProblem = $state('');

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
			proof = await fetchProofStatus(listingId);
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
			setup = await fetchListingSetup(listingId).catch(() => setup);
		} finally {
			publishing = false;
		}
	}

	async function removeRefused(photoId: string) {
		if (removing) return;
		removing = photoId;
		photoProblem = '';
		try {
			setup = await removeListingPhoto(listingId, photoId);
			if (!refusedPhotos(setup.photos).length) message = '';
		} catch (error) {
			photoProblem = failureOf(error).message || 'That did not go through. Try again.';
		} finally {
			removing = '';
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
			<h1>{phase === 'id' ? 'First, verify your ID' : 'Show you can list it'}</h1>
		{/if}

		{#if phase === 'loading'}
			<BrandLoader />
		{:else if phase === 'auth'}
			<p class="lede">Log in to send a document.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'id'}
			<p class="lede">
				We check who is listing the home, so a current ID check comes first. It lasts a year. Your
				listing draft is saved.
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
				Owners, company owners, property managers and renters with permission can list a home.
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

			{#if refused.length}
				<section class="refused" aria-label="Photos we cannot use">
					<h2>{refused.length === 1 ? 'A photo we can’t use' : 'Photos we can’t use'}</h2>
					<p class="lede">
						Listings can only show your place, inside or out. Remove {refused.length === 1
							? 'this photo'
							: 'these photos'} to publish.
					</p>
					<ul>
						{#each refused as photo (photo.id)}
							<li>
								<img src={photo.url} alt={photo.altText} />
								<span
									>{photo.refusal ? `We can’t use it: ${photo.refusal}.` : 'We can’t use it.'}</span
								>
								<Button
									variant="secondary"
									size="md"
									loading={removing === photo.id}
									disabled={!!removing && removing !== photo.id}
									onclick={() => removeRefused(photo.id)}>Remove</Button
								>
							</li>
						{/each}
					</ul>
					{#if photoProblem}<p class="error" role="alert">{photoProblem}</p>{/if}
				</section>
			{:else if setup && blocker && approved && !published}
				<Button
					variant="secondary"
					href={resolve('/hosting/listings/[listingId]/photos', { listingId })}
					>Go to photos and price</Button
				>
			{/if}

			{#if published}
				<Button href={resolve('/stays/[id]', { id: listingId })}>View listing</Button>
			{:else if approved}
				{#if blocker}<p class="lede">{blocker}</p>{/if}
			{/if}

			{#if !approved && !waiting}
				<AuthorityForm {listingId} onresult={showProof} />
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
	.refused {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.refused h2 {
		margin: 0;
		font-size: 18px;
		font-weight: 500;
		letter-spacing: -0.02em;
	}
	.refused ul {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.refused li {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr) auto;
		align-items: center;
		gap: 12px;
		padding: 10px;
		border-radius: 18px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		font-size: 14px;
		line-height: 1.35;
	}
	.refused img {
		width: 64px;
		height: 64px;
		border-radius: 12px;
		object-fit: cover;
	}
	.error {
		margin: 0;
		color: var(--bg-danger, #b3261e);
		font-size: 14px;
	}
</style>
