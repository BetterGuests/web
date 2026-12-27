<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk/client';
	import { failureOf } from '#lib/api/api.ts';
	import {
		fetchListingSetup,
		removeListingPhoto,
		type ListingSetup
	} from '#lib/api/listingMedia.ts';
	import { readString } from '#lib/api/json.ts';
	import { listHostListings } from '#lib/api/hosting.ts';
	import { getHostBilling, isPmsConnected } from '#lib/api/hostBilling.ts';
	import { isCardRefusal, needsNewCard } from '#lib/billing/card.ts';
	import { publishListing } from '#lib/api/listings.ts';
	import { trackConversion } from '#lib/analytics/conversions.ts';
	import { idCheckPath, needsIdCheck } from '#lib/auth/hostGate.ts';
	import { getVerificationStatus } from '#lib/api/verificationStatus.ts';
	import { Button } from '#lib/brand/index.ts';
	import { fireworks } from '#lib/brand/components/celebrate.ts';
	import CardSetupForm from '#lib/components/CardSetupForm.svelte';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import HouseRulesEditor from '#lib/components/HouseRulesEditor.svelte';
	import ListingPreview from '#lib/components/ListingPreview.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import ListingTopBar from '#lib/components/ListingTopBar.svelte';
	import PublishedCelebration from '#lib/components/PublishedCelebration.svelte';
	import { publishFills } from '#lib/stays/listingBar.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { markHostListingPublished } from '#lib/stays/hostListings.ts';
	import { heldPhotos, publishBlocker } from '#lib/stays/listingMedia.ts';
	import { copyFor, copyNote } from '#lib/stays/photoCopies.ts';
	import { followPhotoCopying, photoCopying } from '#lib/stays/photoCopying.svelte.ts';
	import { LIVE_HEADLINE, publishedHeadline } from '#lib/stays/publishedHeadline.ts';
	import ListingStepSkeleton from '#lib/components/skeletons/ListingStepSkeleton.svelte';

	type Phase = 'loading' | 'id' | 'pms' | 'ready' | 'error';

	const FIREWORK_COLORS = ['#EA580C', '#0071E3', '#F59E0B', '#FDBA74', '#EADFCB'];

	const ctx = useClerkContext();
	const listingId = $derived(page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let message = $state('');
	let published = $state(false);
	let publishing = $state(false);
	let setup = $state<ListingSetup | null>(null);
	let needsCard = $state(false);
	let cardDeclined = $state(false);
	let cardOpen = $state(false);
	let headline = $state(LIVE_HEADLINE);

	const copy = $derived(copyFor(photoCopying.copies, listingId));
	const copying = $derived(copy !== undefined && !copy.done);
	const blocker = $derived.by(() => {
		if (copy && copying) return `${copyNote(copy)}. Your listing goes live when they are in.`;
		return setup ? publishBlocker(setup) : '';
	});
	const held = $derived(setup ? heldPhotos(setup.photos) : []);
	const allInReview = $derived(held.every((photo) => photo.inReview));
	let removing = $state('');
	let doomedPhotoId = $state('');
	let confirmingRemoval = $state(false);
	let photoProblem = $state('');

	let failure = $state<unknown>(null);
	let left = false;

	function keepSetup(saved: ListingSetup) {
		setup = saved;
	}

	async function load() {
		try {
			if (needsIdCheck(await getVerificationStatus())) {
				phase = 'id';
				return;
			}
			setup = await fetchListingSetup(listingId);
			if (setup.status === 'published') {
				rememberPublished();
				if (!left) await goto(resolve('/stays/[id]', { id: listingId }), { replace: true });
				return;
			}
			const [pmsConnected, billing] = await Promise.all([isPmsConnected(), getHostBilling()]);
			if (!pmsConnected) {
				phase = 'pms';
				return;
			}
			needsCard = needsNewCard(billing);
			cardDeclined = billing.hasCard && billing.onHold;
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	function exit() {
		void goto(resolve('/hosting/listings'));
	}

	function rememberPublished() {
		if (ctx.auth.userId) markHostListingPublished(ctx.auth.userId, listingId);
	}

	async function chooseHeadline() {
		headline = await listHostListings()
			.then((listings) => publishedHeadline(listings, listingId))
			.catch(() => LIVE_HEADLINE);
	}

	function cardSaved() {
		needsCard = false;
		cardDeclined = false;
		cardOpen = false;
		void publish();
	}

	async function publish() {
		if (publishing) return;
		if (needsCard) {
			cardOpen = true;
			return;
		}
		publishing = true;
		message = '';
		try {
			await publishListing(listingId);
			trackConversion('listing_published');
			await chooseHeadline();
			published = true;
			rememberPublished();
			void fireworks({ palette: FIREWORK_COLORS });
		} catch (error) {
			const agePath = ageConfirmationPath(error, page.url.pathname);
			if (agePath) {
				await goto(resolve(agePath));
				return;
			}
			if (isCardRefusal(error)) {
				needsCard = true;
				cardDeclined = readString(error, 'code') === 'card_declined';
				cardOpen = true;
				return;
			}
			message = failureOf(error).message || 'That did not go through. Try again.';
			setup = await fetchListingSetup(listingId).catch(() => setup);
		} finally {
			publishing = false;
		}
	}

	function askToRemove(photoId: string) {
		doomedPhotoId = photoId;
		confirmingRemoval = true;
	}

	function confirmRemoval() {
		confirmingRemoval = false;
		void removeRefused(doomedPhotoId);
	}

	async function removeRefused(photoId: string) {
		if (removing) return;
		removing = photoId;
		photoProblem = '';
		try {
			setup = await removeListingPhoto(listingId, photoId);
			if (!heldPhotos(setup.photos).length) message = '';
		} catch (error) {
			photoProblem = failureOf(error).message || 'That did not go through. Try again.';
		} finally {
			removing = '';
		}
	}

	onMount(() => {
		void load();
		const unfollow = followPhotoCopying();
		return () => {
			left = true;
			unfollow();
		};
	});

	let wasCopying = false;

	$effect(() => {
		const finished = wasCopying && !copying;
		wasCopying = copying;
		if (finished) untrack(() => void load());
	});
</script>

<svelte:head>
	<title>Publish your listing · BetterGuests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="screen">
	<ListingTopBar onexit={exit} />
	<main class="content" class:split={phase === 'loading' || (phase === 'ready' && !published)}>
		{#if phase === 'loading'}
			<ListingStepSkeleton step="publish" />
		{:else if phase === 'id'}
			<h1>Verify your ID</h1>
			<p class="lede">Publishing needs an ID check. It lasts a year.</p>
			<Button href={resolve(idCheckPath(page.url.pathname))}>Verify my ID</Button>
			<Button
				variant="secondary"
				href={resolve('/hosting/listings/[listingId]/photos', { listingId })}
			>
				Add photos and price first
			</Button>
		{:else if phase === 'pms'}
			<h1>Connect your property system</h1>
			<p class="lede">You need one to publish. Your draft is saved.</p>
			<Button href={resolve('/onboarding/step-2-import')}>Connect it</Button>
		{:else if phase === 'error'}
			<ProblemScreen error={failure} onretry={load} />
		{:else if published}
			<PublishedCelebration photoUrl={setup?.photos[0]?.url ?? ''} {headline} />
		{:else}
			<h1>Publish your listing</h1>
			<div class="columns">
				<div class="column">
					{#if held.length}
						<section class="refused" aria-label="Photos that need attention">
							<h2>
								{#if allInReview}
									Our team is checking {held.length === 1 ? 'a photo' : 'some photos'}
								{:else}
									{held.length === 1 ? 'A photo we can’t use' : 'Photos we can’t use'}
								{/if}
							</h2>
							<p class="lede">
								{#if allInReview}Publish when they are done, or remove them now.{:else}
									Remove {held.length === 1 ? 'this photo' : 'these photos'} to publish.
								{/if}
							</p>
							<ul>
								{#each held as photo (photo.id)}
									<li>
										<img src={photo.url} alt={photo.altText} />
										<span>
											{#if photo.inReview}
												Our team is checking it.
											{:else}
												{photo.refusal ? `We can’t use it: ${photo.refusal}.` : 'We can’t use it.'}
											{/if}
										</span>
										<Button
											variant="secondary"
											size="md"
											loading={removing === photo.id}
											disabled={!!removing && removing !== photo.id}
											onclick={() => {
												askToRemove(photo.id);
											}}>Remove</Button
										>
									</li>
								{/each}
							</ul>
							<ErrorToast message={photoProblem} />
						</section>
					{:else if blocker}
						<p class="lede" role="status">{blocker}</p>
						<Button
							variant="secondary"
							href={resolve('/hosting/listings/[listingId]/photos', { listingId })}
							>Go to photos and price</Button
						>
					{/if}
					{#if setup?.photos.length}<ListingPreview {setup} />{/if}
				</div>
				{#if setup}
					<div class="column rules">
						<HouseRulesEditor {listingId} {setup} onsaved={keepSetup} />
					</div>
				{/if}
			</div>
		{/if}
	</main>

	{#if phase === 'ready'}
		<div class="dock">
			<ListingStepBar fills={publishFills(!blocker, published)} label="Publish">
				{#snippet note()}
					<ErrorToast {message} />
				{/snippet}
				{#snippet back()}
					<Button
						variant={published ? 'link' : 'ghost'}
						size="md"
						href={published
							? resolve('/hosting/listings/[listingId]/photos', { listingId })
							: resolve('/hosting/listings/[listingId]/price', { listingId })}
					>
						{published ? 'Edit photos and price' : 'Back'}
					</Button>
				{/snippet}
				{#if published}
					<Button variant="primary" size="md" href={resolve('/stays/[id]', { id: listingId })}
						>View listing</Button
					>
				{:else}
					<Button
						variant="primary"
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

<Modal bind:open={cardOpen} narrow title={cardDeclined ? 'Add your card again' : 'Add a card'}>
	<div class="fee">
		{#if cardDeclined}
			<p class="declined" role="alert">
				A booking fee did not go through on your card. Add it again or use another card to publish.
			</p>
		{/if}
		<p class="lede">
			When a booking confirms, we charge this card 10% of the stay price, not counting cleaning.
		</p>
		{#if cardOpen}<CardSetupForm onsaved={cardSaved} />{/if}
	</div>
</Modal>

<ConfirmDelete
	bind:open={confirmingRemoval}
	title="Delete this photo?"
	message="It will be removed from your listing."
	onconfirm={confirmRemoval}
/>

<style>
	.fee {
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: 100%;
	}
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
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
	.columns,
	.column {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
	}
	@media (min-width: 900px) {
		.content.split {
			width: min(100%, 1040px);
		}
		.columns {
			display: grid;
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			align-items: start;
			gap: 24px;
		}
		.rules {
			position: sticky;
			top: 24px;
		}
	}
	h1 {
		margin: 4px 0;
		font-family: var(--bg-sans);
		font-size: clamp(26px, 5vw, 36px);
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.05;
		text-wrap: balance;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.declined {
		margin: 0;
		color: var(--bg-error);
		font-size: 15px;
		line-height: 1.45;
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
		border-radius: var(--bg-radius-chip);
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
</style>
