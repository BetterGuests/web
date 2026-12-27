<script lang="ts">
	import { fetchListingSetup } from '#lib/api/listingMedia.ts';
	import { publishListing } from '#lib/api/listings.ts';
	import PhotoProblemsOverlay from '#lib/components/PhotoProblemsOverlay.svelte';
	import ProgressPanel from '#lib/components/ProgressPanel.svelte';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import { photoProblemGroups, type PlacePhotos } from '#lib/stays/photoProblems.ts';
	import { publishDrafts, type PublishResult } from '#lib/stays/publishDrafts.ts';

	interface Props {
		onresult?: (result: PublishResult) => void | Promise<void>;
	}

	let { onresult }: Props = $props();

	let running = $state(false);
	let current = $state({ title: '', done: 0, total: 0 });
	let held = $state<PlacePhotos[]>([]);
	let heldListings: HostListing[] = [];
	let release: ((again: boolean) => void) | undefined;

	async function photosOf(listing: HostListing): Promise<PlacePhotos> {
		const { photos } = await fetchListingSetup(listing.id).catch(() => ({ photos: [] }));
		return { id: listing.id, title: listing.title, photos };
	}

	async function attempt(drafts: readonly HostListing[]) {
		running = true;
		current = { title: '', done: 0, total: drafts.length };
		try {
			const result = await publishDrafts(drafts, publishListing, (listing, done) => {
				current = { title: listing.title, done, total: drafts.length };
			});
			current = { ...current, done: drafts.length };
			const places = await Promise.all(result.failures.map(({ listing }) => photosOf(listing)));
			held = places.filter((place) => photoProblemGroups([place]).length > 0);
			const heldIds = held.map((place) => place.id);
			heldListings = drafts.filter((listing) => heldIds.includes(listing.id));
			await onresult?.({
				published: result.published,
				failures: result.failures.filter(({ listing }) => !heldIds.includes(listing.id))
			});
		} finally {
			running = false;
		}
	}

	export async function publish(drafts: readonly HostListing[]): Promise<void> {
		let next: readonly HostListing[] = drafts;
		while (next.length > 0) {
			await attempt(next);
			if (held.length === 0) return;
			const again = await new Promise<boolean>((choose) => {
				release = choose;
			});
			next = again ? heldListings : [];
			held = [];
		}
	}

	function show(dialog: HTMLDialogElement) {
		dialog.showModal();
	}
</script>

{#if running}
	<dialog
		class="screen"
		aria-label="Publishing your places"
		{@attach show}
		oncancel={(event) => {
			event.preventDefault();
		}}
	>
		<div class="middle">
			<ProgressPanel
				title={current.total === 1
					? 'Publishing your place'
					: `Publishing your ${current.total} places`}
				note={current.title ? `Checking photos for ${current.title}` : 'Getting ready'}
				done={current.done}
				total={current.total}
			/>
		</div>
	</dialog>
{:else if held.length > 0}
	<PhotoProblemsOverlay
		places={held}
		onclose={() => release?.(false)}
		onagain={() => release?.(true)}
	/>
{/if}

<style>
	.screen {
		position: fixed;
		inset: 0;
		box-sizing: border-box;
		width: 100%;
		max-width: none;
		height: 100%;
		max-height: none;
		margin: 0;
		padding: 24px;
		border: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
	}
	.middle {
		display: flex;
		align-items: center;
		width: min(420px, 100%);
		height: 100%;
		margin: 0 auto;
	}
</style>
