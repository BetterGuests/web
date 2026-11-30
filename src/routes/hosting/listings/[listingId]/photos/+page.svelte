<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import {
		fetchListingSetup,
		removeListingPhoto,
		reorderListingPhotos,
		uploadListingPhoto,
		type ListingSetup
	} from '#lib/api/listingMedia.ts';
	import { BrandLoader, Button } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import ListingStepBar from '#lib/components/ListingStepBar.svelte';
	import ListingTopBar from '#lib/components/ListingTopBar.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PhotoGrid from '#lib/components/PhotoGrid.svelte';
	import PhotoUploadToast from '#lib/components/PhotoUploadToast.svelte';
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
	import { toolSheet } from '#lib/ui/toolSheet.ts';

	type Phase = 'loading' | 'ready' | 'error';

	const sheet = toolSheet();
	const listingId = $derived(sheet?.listingId ?? page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let setup = $state<ListingSetup | null>(null);
	let photoMessage = $state('');
	let doomedPhotoId = $state('');
	let confirmingRemoval = $state(false);
	let uploading = $state(false);
	let inFlight = $state(0);
	let removingIds = $state<string[]>([]);
	let overlayOpen = $state(false);
	let queued = $state(0);
	let finished = $state(0);

	interface UploadProgress {
		preview: string;
		done: number;
		total: number;
		added: number;
		finished: boolean;
	}

	const FINISHED_TOAST_MS = 2600;
	const UPLOAD_CONCURRENCY = 3;
	let progress = $state<UploadProgress | null>(null);
	let progressTimer: ReturnType<typeof setTimeout> | undefined;

	function showProgress(next: UploadProgress | null) {
		clearTimeout(progressTimer);
		if (progress?.preview && progress.preview !== next?.preview)
			URL.revokeObjectURL(progress.preview);
		progress = next;
	}

	const shownPhotos = $derived(
		(setup?.photos ?? []).filter((photo) => !removingIds.includes(photo.id))
	);
	const count = $derived(shownPhotos.length);
	const sortable = $derived(inFlight === 0 && removingIds.length === 0);
	let latestReorder = 0;
	const enough = $derived(count >= MIN_PHOTOS);

	let failure = $state<unknown>(null);

	async function load() {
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
		const room = MAX_PHOTOS - count;
		const refused: string[] = [];
		const batch = files.slice(0, room).filter((file) => {
			const problem = photoChoiceProblem(file.type, file.size, file.name);
			if (problem) photoMessage = problem;
			return !problem;
		});
		const listedBefore = new Set(setup?.photos.map((photo) => photo.id));
		queued = batch.length;
		finished = 0;
		let added = 0;
		let started = 0;
		let stopped = false;

		async function uploadNext(): Promise<void> {
			for (let file = batch[started]; !stopped && file; file = batch[started]) {
				started += 1;
				inFlight += 1;
				showProgress({
					preview: URL.createObjectURL(file),
					done: finished,
					total: batch.length,
					added,
					finished: false
				});
				try {
					const latest = await uploadListingPhoto(listingId, file);
					setup = keepParallelAdds(latest, setup, listedBefore);
					added += 1;
				} catch (error) {
					if (isRefusedPhoto(error)) {
						refused.push(refusedPhotoNotice(file.name, failureOf(error).message));
					} else {
						stopped = true;
						photoMessage = await explain(error);
					}
				} finally {
					inFlight -= 1;
					finished += 1;
					if (progress) progress = { ...progress, done: finished, added };
				}
			}
		}

		await Promise.all(
			Array.from({ length: Math.min(UPLOAD_CONCURRENCY, batch.length) }, uploadNext)
		);
		if (added) {
			try {
				setup = await fetchListingSetup(listingId);
			} catch {
				photoMessage ||= 'Some photos may not show yet. Refresh to see them all.';
			}
		}
		if (files.length > room) photoMessage = `A listing can have up to ${MAX_PHOTOS} photos.`;
		photoMessage = [...refused, photoMessage].filter(Boolean).join('\n');
		uploading = false;
		if (!added || !progress) {
			showProgress(null);
			return;
		}
		progress = { ...progress, added, finished: true };
		progressTimer = setTimeout(() => {
			showProgress(null);
		}, FINISHED_TOAST_MS);
	}

	function keepParallelAdds(
		latest: ListingSetup,
		current: ListingSetup | null,
		listedBefore: ReadonlySet<string>
	): ListingSetup {
		const latestIds = new Set(latest.photos.map((photo) => photo.id));
		const addedElsewhere = (current?.photos ?? []).filter(
			(photo) => !latestIds.has(photo.id) && !listedBefore.has(photo.id)
		);
		return { ...latest, photos: [...latest.photos, ...addedElsewhere] };
	}

	function askToRemove(photoId: string) {
		doomedPhotoId = photoId;
		confirmingRemoval = true;
	}

	function confirmRemoval() {
		confirmingRemoval = false;
		void remove(doomedPhotoId);
	}

	async function remove(photoId: string) {
		if (removingIds.includes(photoId)) return;
		removingIds = [...removingIds, photoId];
		photoMessage = '';
		try {
			setup = await removeListingPhoto(listingId, photoId);
		} catch (error) {
			photoMessage = await explain(error);
		} finally {
			removingIds = removingIds.filter((id) => id !== photoId);
		}
	}

	async function reorder(photoIds: string[]) {
		if (!setup) return;
		const before = setup;
		const ticket = ++latestReorder;
		const byId = new Map(before.photos.map((photo) => [photo.id, photo]));
		setup = { ...before, photos: photoIds.flatMap((id) => byId.get(id) ?? []) };
		photoMessage = '';
		try {
			const saved = await reorderListingPhotos(listingId, photoIds);
			if (ticket === latestReorder) setup = saved;
		} catch (error) {
			if (ticket !== latestReorder) return;
			setup = before;
			photoMessage = await explain(error);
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
		{:else if phase === 'error' || !setup}
			<ProblemScreen error={failure} onretry={load} />
		{:else}
			<section class="block" aria-label="Photos">
				<p class="lede" role="status">{photoRequirement(count)}</p>
				<PhotoGrid
					photos={shownPhotos}
					pending={inFlight}
					{sortable}
					onadd={addPhotos}
					onremove={askToRemove}
					onreorder={reorder}
				/>
				{#if photoMessage && !overlayOpen}{@render notice()}{/if}
			</section>
		{/if}
	</main>

	{#if phase === 'ready' && setup && !sheet}
		<div class="dock">
			<ListingStepBar fills={mediaFills(count, setup.nightlyCents)} label="Photos">
				{#snippet back()}
					<Button variant="ghost" size="md" href={resolve('/account#listings')}>Back</Button>
				{/snippet}
				<Button variant="primary" size="md" onclick={toPrice}>Continue</Button>
			</ListingStepBar>
		</div>
	{/if}
</div>

{#snippet notice()}
	<div class="notice" role="alert">
		<p>{photoMessage}</p>
		<button
			type="button"
			class="dismiss"
			aria-label="Dismiss"
			onclick={() => {
				photoMessage = '';
			}}
		>
			<Icon name="close" size={16} />
		</button>
	</div>
{/snippet}

{#if progress}
	<PhotoUploadToast {...progress} />
{/if}

<Modal bind:open={overlayOpen} title="Upload photos">
	{#if setup}
		<div class="overlay">
			<p class="lede" role="status">
				{uploading ? `${finished} of ${queued} uploaded` : photoRequirement(count)}
			</p>
			<PhotoGrid
				photos={shownPhotos}
				pending={inFlight}
				{sortable}
				onadd={addPhotos}
				onremove={askToRemove}
				onreorder={reorder}
			/>
			{#if photoMessage}{@render notice()}{/if}
			{#if enough}
				<Button variant="primary" fullWidth disabled={uploading} onclick={toPrice}>Continue</Button>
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
	.notice {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		padding: 12px 8px 12px 16px;
		border-radius: 14px;
		background: color-mix(in srgb, var(--bg-error) 10%, var(--bg-card));
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--bg-error) 30%, transparent);
		color: var(--bg-ink);
		font-size: 14px;
		line-height: 1.45;
	}
	.notice p {
		flex: 1;
		min-width: 0;
		margin: 2px 0 0;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.dismiss {
		position: relative;
		flex-shrink: 0;
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink-2);
		cursor: pointer;
	}
	.dismiss::before {
		content: '';
		position: absolute;
		inset: -8px;
	}
	.dismiss:hover {
		background: color-mix(in srgb, var(--bg-ink) 8%, transparent);
		color: var(--bg-ink);
	}
	.dismiss:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
</style>
