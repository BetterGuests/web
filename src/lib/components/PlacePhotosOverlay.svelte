<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import type { ListingSetup } from '#lib/api/listingMedia.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import PhotoGrid from '#lib/components/PhotoGrid.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { photoRequirement } from '#lib/stays/listingMedia.ts';
	import { ListingPhotos } from '#lib/stays/listingPhotoEditor.svelte.ts';

	interface Props {
		listingId: string;
		title: string;
		onchange: (setup: ListingSetup) => void;
		onclose: () => void;
	}

	let { listingId, title, onchange, onclose }: Props = $props();

	let open = $state(true);
	let loading = $state(true);
	let failed = $state(false);

	const photos = new ListingPhotos(() => listingId, explain);

	async function load() {
		loading = true;
		failed = false;
		try {
			await photos.load();
		} catch {
			failed = true;
		} finally {
			loading = false;
		}
	}

	async function explain(error: unknown): Promise<string> {
		const agePath = ageConfirmationPath(error, page.url.pathname);
		if (agePath) {
			open = false;
			await goto(resolve(agePath));
			return '';
		}
		return failureOf(error).message || 'That did not go through. Try again.';
	}

	function finish() {
		open = false;
		onclose();
	}

	$effect(() => {
		const { setup } = photos;
		if (setup)
			untrack(() => {
				onchange(setup);
			});
	});

	$effect(() => {
		untrack(() => void load());
	});
</script>

<Modal bind:open {title} {onclose}>
	<div class="editor">
		{#if loading}
			<Skeleton height="240px" radius="var(--bg-radius-card)" />
		{:else if failed}
			<RetryCard message="We could not load these photos." busy={false} onretry={load} />
		{:else}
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
				onremove={(id: string) => void photos.remove(id)}
				onreorder={(ids: string[]) => void photos.reorder(ids)}
			/>
			<ErrorToast message={photos.message} />
			<Button variant="dark" fullWidth disabled={photos.uploading} onclick={finish}>Done</Button>
		{/if}
	</div>
</Modal>

<style>
	.editor {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
		text-align: left;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		font-variant-numeric: tabular-nums;
		line-height: 1.45;
	}
</style>
