<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { isSignedIn, failureOf } from '#lib/api/api.ts';
	import {
		fetchListingSetup,
		removeListingPhoto,
		setNightlyPrice,
		uploadListingPhoto,
		type ListingSetup
	} from '#lib/api/listingMedia.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { Button, TopBar } from '#lib/brand/index.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import {
		MAX_PHOTOS,
		PHOTO_TYPES,
		isRefusedPhoto,
		refusedPhotoNotice,
		nightlyCents,
		photoChoiceProblem,
		priceInput,
		publishBlocker
	} from '#lib/stays/listingMedia.ts';

	type Phase = 'loading' | 'auth' | 'ready' | 'error';

	const listingId = $derived(page.params.listingId ?? '');

	let phase = $state<Phase>('loading');
	let setup = $state<ListingSetup | null>(null);
	let price = $state('');
	let priceMessage = $state('');
	let photoMessage = $state('');
	let saving = $state(false);
	let uploading = $state(false);
	let removing = $state('');

	const blocker = $derived(setup ? publishBlocker(setup) : '');
	const full = $derived((setup?.photos.length ?? 0) >= MAX_PHOTOS);

	async function load() {
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			setup = await fetchListingSetup(listingId);
			price = priceInput(setup.nightlyCents);
			phase = 'ready';
		} catch {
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

	async function savePrice(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		const cents = nightlyCents(price);
		if (cents === null) {
			priceMessage = 'Enter a price from $1 to $100,000.';
			return;
		}
		saving = true;
		priceMessage = '';
		try {
			setup = await setNightlyPrice(listingId, cents);
			price = priceInput(setup.nightlyCents);
			priceMessage = 'Price saved.';
		} catch (error) {
			priceMessage = await explain(error);
		} finally {
			saving = false;
		}
	}

	async function addPhotos(event: Event & { currentTarget: HTMLInputElement }) {
		const files = [...(event.currentTarget.files ?? [])];
		event.currentTarget.value = '';
		if (!files.length || uploading) return;
		uploading = true;
		photoMessage = '';
		const room = MAX_PHOTOS - (setup?.photos.length ?? 0);
		const refused: string[] = [];
		for (const file of files.slice(0, room)) {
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
	<title>Photos and price · BetterGuests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="screen">
	<TopBar backHref="/account#listings" title="Photos and price" />
	<main class="content">
		<h1>Make it shine</h1>

		{#if phase === 'loading'}
			<p class="lede" role="status">Loading…</p>
		{:else if phase === 'auth'}
			<p class="lede">Log in to edit your listing.</p>
			<Button onclick={load}>Log in or sign up</Button>
		{:else if phase === 'error' || !setup}
			<p class="lede" role="alert">We could not load this listing.</p>
			<Button onclick={load}>Try again</Button>
		{:else}
			<section class="block" aria-labelledby="photos-title">
				<h2 id="photos-title">Photos</h2>
				{#if setup.photos.length}
					<ul class="photos">
						{#each setup.photos as photo, index (photo.id)}
							<li>
								<img src={photo.url} alt={photo.altText || `Listing photo ${index + 1}`} />
								<Button
									variant="ghost"
									size="sm"
									loading={removing === photo.id}
									disabled={!!removing}
									onclick={() => remove(photo.id)}>Remove</Button
								>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="lede">No photos yet. The first one you add is the cover.</p>
				{/if}
				<label class="field">
					<span>Add photos (JPEG, PNG or WebP, up to {MAX_PHOTOS})</span>
					<input
						type="file"
						multiple
						accept={PHOTO_TYPES.join(',')}
						disabled={uploading || full}
						onchange={addPhotos}
					/>
				</label>
				<p class="lede">Photos must show your place. We check each one before it is added.</p>
				{#if uploading}<p class="lede" role="status">Uploading and checking…</p>{/if}
				{#if photoMessage}<p class="error" role="alert">{photoMessage}</p>{/if}
			</section>

			<form class="block" onsubmit={savePrice} novalidate>
				<h2>Nightly price</h2>
				<label class="field">
					<span>US dollars per night</span>
					<input type="text" inputmode="decimal" autocomplete="off" bind:value={price} />
				</label>
				<Button type="submit" loading={saving}>Save price</Button>
				{#if priceMessage}<p class="lede" role="status">{priceMessage}</p>{/if}
			</form>

			{#if blocker}<p class="lede">{blocker}</p>{/if}
			<Button
				variant="secondary"
				href={resolve('/hosting/listings/[listingId]/proof', { listingId })}
			>
				{setup.status === 'published' ? 'Back to listing status' : 'Next: proof and publish'}
			</Button>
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
	.content,
	.block {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
	}
	.content {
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
	h2 {
		margin: 8px 0 0;
		font-size: 18px;
		font-weight: 500;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.photos {
		display: flex;
		gap: 12px;
		margin: 0;
		padding: 0 0 4px;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		list-style: none;
	}
	.photos li {
		display: flex;
		flex: 0 0 220px;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
		scroll-snap-align: start;
	}
	.photos img {
		width: 220px;
		aspect-ratio: 4 / 3;
		border-radius: 18px;
		background: var(--bg-card);
		object-fit: cover;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	input {
		box-sizing: border-box;
		width: 100%;
		padding: 10px 12px;
		border: 1px solid var(--bg-ink-2);
		border-radius: 12px;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
	}
	.error {
		white-space: pre-line;
		margin: 0;
		color: var(--bg-danger, #b3261e);
		font-size: 14px;
	}
</style>
