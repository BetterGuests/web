<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import { Button } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import ListingTopBar from '#lib/components/ListingTopBar.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import PhotoGrid from '#lib/components/PhotoGrid.svelte';
	import PhotoUploadToast from '#lib/components/PhotoUploadToast.svelte';
	import { mediaFills } from '#lib/stays/listingBar.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { MIN_PHOTOS, photoRequirement } from '#lib/stays/listingMedia.ts';
	import { ListingPhotos } from '#lib/stays/listingPhotoEditor.svelte.ts';
	import ListingStepSkeleton from '#lib/components/skeletons/ListingStepSkeleton.svelte';

	type Phase = 'loading' | 'ready' | 'error';

	const listingId = $derived(page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let doomedPhotoId = $state('');
	let confirmingRemoval = $state(false);
	let overlayOpen = $state(false);
	let failure = $state<unknown>(null);

	const photos = new ListingPhotos(() => listingId, explain);
	const setup = $derived(photos.setup);
	const enough = $derived(photos.count >= MIN_PHOTOS);

	async function load() {
		try {
			await photos.load();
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
		void goto(resolve('/hosting/listings'));
	}

	async function toPrice() {
		if (photos.uploading || !enough) {
			overlayOpen = true;
			return;
		}
		overlayOpen = false;
		await goto(resolve('/hosting/listings/[listingId]/price', { listingId }));
	}

	function askToRemove(photoId: string) {
		doomedPhotoId = photoId;
		confirmingRemoval = true;
	}

	function confirmRemoval() {
		confirmingRemoval = false;
		void photos.remove(doomedPhotoId);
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
			<ListingStepSkeleton step="photos" />
		{:else if phase === 'error' || !setup}
			<ProblemScreen error={failure} onretry={load} />
		{:else}
			<section class="block" aria-label="Photos">
				<p class="lede" role="status">{photoRequirement(photos.count)}</p>
				<PhotoGrid
					photos={photos.shown}
					pending={photos.inFlight}
					sortable={photos.sortable}
					onadd={(files: File[]) => void photos.add(files)}
					onremove={askToRemove}
					onreorder={(ids: string[]) => void photos.reorder(ids)}
				/>
				<ErrorToast message={photos.message} />
			</section>
		{/if}
	</main>

	{#if phase === 'ready' && setup}
		<div class="dock">
			<ListingStepBar fills={mediaFills(photos.count, setup.nightlyCents)} label="Photos">
				{#snippet back()}
					<Button variant="ghost" size="md" href={resolve('/hosting/listings')}>Back</Button>
				{/snippet}
				<Button variant="primary" size="md" onclick={toPrice}>Continue to pricing</Button>
			</ListingStepBar>
		</div>
	{/if}
</div>

{#if photos.progress}
	<PhotoUploadToast {...photos.progress} />
{/if}

<Modal bind:open={overlayOpen} title="Upload photos">
	{#if setup}
		<div class="overlay">
			<p class="lede" role="status">
				{photos.uploading
					? `${photos.finished} of ${photos.queued} uploaded`
					: photoRequirement(photos.count)}
			</p>
			<PhotoGrid
				photos={photos.shown}
				pending={photos.inFlight}
				sortable={photos.sortable}
				onadd={(files: File[]) => void photos.add(files)}
				onremove={askToRemove}
				onreorder={(ids: string[]) => void photos.reorder(ids)}
			/>
			{#if enough}
				<Button variant="primary" fullWidth disabled={photos.uploading} onclick={toPrice}
					>Continue to pricing</Button
				>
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

<ConfirmDelete
	bind:open={confirmingRemoval}
	title="Delete this photo?"
	message="It will be removed from your listing."
	onconfirm={confirmRemoval}
/>

<style>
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
		text-wrap: balance;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
</style>
