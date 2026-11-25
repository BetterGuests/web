<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { isSignedIn, failureOf } from '#lib/api/api.ts';
	import {
		fetchListingSetup,
		removeListingPhoto,
		uploadListingPhoto,
		type ListingSetup
	} from '#lib/api/listingMedia.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { BrandLoader, Button } from '#lib/brand/index.ts';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import ListingTopBar from '#lib/components/ListingTopBar.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import PhotoGrid from '#lib/components/PhotoGrid.svelte';
	import { mediaFills } from '#lib/stays/listingBar.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import {
		MAX_PHOTOS,
		MIN_PHOTOS,
		isRefusedPhoto,
		photoRequirement,
		refusedPhotoNotice,
		photoChoiceProblem
	} from '#lib/stays/listingMedia.ts';

	type Phase = 'loading' | 'auth' | 'ready' | 'error';

	const listingId = $derived(page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let setup = $state<ListingSetup | null>(null);
	let photoMessage = $state('');
	let uploading = $state(false);
	let removing = $state('');
	let overlayOpen = $state(false);
	let queued = $state(0);
	let finished = $state(0);

	const count = $derived(setup?.photos.length ?? 0);
	const enough = $derived(count >= MIN_PHOTOS);

	let failure = $state<unknown>(null);

	async function load() {
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			setup = await fetchListingSetup(listingId);
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	async function explain(error: unknown): Promise<string> {
		const agePath = ageConfirmationPath(error, page.url.pathname);
		if (agePath) {
			await goto(resolve(agePath));
			return '';
		}
		return failureOf(error).message || 'That did not go through. Try again.';
	}

	function exit() {
		void goto(resolve('/account#listings'));
	}

	async function toPrice() {
		if (uploading || !enough) {
			overlayOpen = true;
			return;
		}
		overlayOpen = false;
		await goto(resolve('/hosting/listings/[listingId]/price', { listingId }));
	}

	async function addPhotos(files: File[]) {
		if (!files.length || uploading) return;
		uploading = true;
		photoMessage = '';
		const room = MAX_PHOTOS - (setup?.photos.length ?? 0);
		const refused: string[] = [];
		const batch = files.slice(0, room);
		queued = batch.length;
		finished = 0;
		for (const [index, file] of batch.entries()) {
			finished = index;
			const problem = photoChoiceProblem(file.type, file.size);
			if (problem) {
				photoMessage = problem;
				continue;
			}
			try {
				setup = await uploadListingPhoto(listingId, file);
			} catch (error) {
				if (isRefusedPhoto(error)) {
					refused.push(refusedPhotoNotice(file.name, failureOf(error).message));
					continue;
				}
				photoMessage = await explain(error);
				break;
			}
		}
		if (files.length > room) photoMessage = `A listing can have up to ${MAX_PHOTOS} photos.`;
		photoMessage = [...refused, photoMessage].filter(Boolean).join('\n');
		uploading = false;
	}

	async function remove(photoId: string) {
		if (removing) return;
		removing = photoId;
		photoMessage = '';
		try {
			setup = await removeListingPhoto(listingId, photoId);
		} catch (error) {
			photoMessage = await explain(error);
		} finally {
			removing = '';
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Photos · BetterGuests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="screen">
	<ListingTopBar onexit={exit} />
	<main class="content">
		{#if phase !== 'error' && phase !== 'loading'}<h1>Show your place</h1>{/if}

		{#if phase === 'loading'}
			<BrandLoader />
		{:else if phase === 'auth'}
			<p class="lede">Log in to edit your listing.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'error' || !setup}
			<ProblemScreen error={failure} onretry={load} />
		{:else}
			<section class="block" aria-label="Photos">
				<p class="lede" role="status">{photoRequirement(count)}</p>
				<PhotoGrid
					photos={setup.photos}
					{uploading}
					{removing}
					onadd={addPhotos}
					onremove={remove}
				/>
				<p class="lede">
					Only photos of your house, inside or out. We check each one before it is added.
				</p>
				{#if photoMessage && !overlayOpen}<p class="error" role="alert">{photoMessage}</p>{/if}
			</section>
		{/if}
	</main>

	{#if phase === 'ready' && setup}
		<div class="dock">
			<ListingStepBar fills={mediaFills(setup.photos.length, setup.nightlyCents)} label="Photos">
				{#snippet back()}
					<Button variant="ghost" size="md" href={resolve('/account#listings')}>Back</Button>
				{/snippet}
				<Button variant="leather" size="md" onclick={toPrice}>Continue</Button>
			</ListingStepBar>
		</div>
	{/if}
</div>

<Modal bind:open={overlayOpen} small title="Upload photos">
	{#if setup}
		<div class="overlay">
			<p class="lede" role="status">
				{uploading
					? `Uploading and checking ${Math.min(finished + 1, queued)} of ${queued}…`
					: photoRequirement(count)}
			</p>
			<PhotoGrid photos={setup.photos} {uploading} {removing} onadd={addPhotos} onremove={remove} />
			{#if photoMessage}<p class="error" role="alert">{photoMessage}</p>{/if}
			{#if enough}
				<Button variant="leather" fullWidth disabled={uploading} onclick={toPrice}>Continue</Button>
			{:else}
				<Button
					variant="secondary"
					fullWidth
					onclick={() => {
						overlayOpen = false;
					}}>Close</Button
				>
			{/if}
		</div>
	{/if}
</Modal>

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
	.overlay {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.overlay .lede {
		text-align: center;
	}
	.dock {
		position: sticky;
		bottom: 0;
		margin: auto calc(-1 * var(--bg-page-x)) 0;
		padding-top: 24px;
	}
	.content,
	.block {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
	}
	.content {
		box-sizing: border-box;
		width: min(100%, 640px);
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
	.error {
		white-space: pre-line;
		margin: 0;
		color: var(--bg-danger, #b3261e);
		font-size: 14px;
	}
</style>
