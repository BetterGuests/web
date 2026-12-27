<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { removeListingPhoto } from '#lib/api/listingMedia.ts';
	import { Button } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import {
		photoProblemGroups,
		photosStillNeeded,
		type PhotoProblem,
		type PlacePhotos
	} from '#lib/stays/photoProblems.ts';

	interface Props {
		places: readonly PlacePhotos[];
		onclose: () => void;
		onagain: () => void;
	}

	let { places, onclose, onagain }: Props = $props();

	let open = $state(true);
	let current = $state.raw<readonly PlacePhotos[]>(untrack(() => places));
	let deleting = $state<string[]>([]);
	let doomed = $state.raw<readonly PhotoProblem[]>([]);
	let confirming = $state(false);
	let problem = $state('');

	const groups = $derived(photoProblemGroups(current));
	const count = $derived(groups.reduce((sum, group) => sum + group.problems.length, 0));
	const cleared = $derived(current.some((place) => photoProblemGroups([place]).length === 0));
	const short = $derived(
		groups.length ? [] : current.filter((place) => photosStillNeeded(place) > 0)
	);
	const title = $derived.by(() => {
		if (count === 0) return short.length ? 'Almost there' : 'All sorted';
		return count === 1 ? '1 photo needs you' : `${count} photos need you`;
	});

	const photoCount = (total: number) => (total === 1 ? '1 photo' : `${total} photos`);

	async function remove(targets: readonly PhotoProblem[]) {
		if (deleting.length > 0) return;
		deleting = targets.map((target) => target.photo.id);
		problem = '';
		try {
			for (const { listingId, photo } of targets) {
				const { photos } = await removeListingPhoto(listingId, photo.id);
				current = current.map((place) => (place.id === listingId ? { ...place, photos } : place));
			}
		} catch (error) {
			problem = failureOf(error).message || 'That did not go through. Try again.';
		} finally {
			deleting = [];
		}
	}

	function askToRemove(targets: readonly PhotoProblem[]) {
		doomed = targets;
		confirming = true;
	}

	function confirmRemoval() {
		confirming = false;
		void remove(doomed);
	}
</script>

<Modal bind:open {title} {onclose}>
	<div class="groups">
		{#if count > 0}
			<p class="lede">
				These photos are holding back your places. Delete them, then publish again.
			</p>
		{:else}
			<p class="lede" role="status">
				{short.length ? 'These places need more photos.' : 'You can publish again now.'}
			</p>
		{/if}
		<ErrorToast message={problem} />
		{#each groups as group (group.reason)}
			<section aria-label={group.reason}>
				<header>
					<div>
						<h3>{group.reason}</h3>
						<p>
							{group.inReview
								? 'Wait for us, or delete them to publish now.'
								: photoCount(group.problems.length)}
						</p>
					</div>
					{#if group.problems.length > 1}
						<Button
							variant="dangerSoft"
							size="sm"
							disabled={deleting.length > 0}
							onclick={() => {
								askToRemove(group.problems);
							}}>Delete all {group.problems.length}</Button
						>
					{/if}
				</header>
				<ul>
					{#each group.problems as entry (entry.photo.id)}
						<li>
							<img src={entry.photo.url} alt={entry.photo.altText} loading="lazy" />
							<span class="place">{entry.listingTitle}</span>
							<Button
								variant="secondary"
								size="sm"
								fullWidth
								aria-label={`Delete photo from ${entry.listingTitle}`}
								loading={deleting.includes(entry.photo.id)}
								disabled={deleting.length > 0}
								onclick={() => void remove([entry])}>Delete</Button
							>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
		{#each short as place (place.id)}
			<div class="short">
				<span>{place.title} needs {photosStillNeeded(place)} more</span>
				<Button
					variant="secondary"
					size="sm"
					href={resolve('/hosting/listings/[listingId]/photos', { listingId: place.id })}
					>Add photos</Button
				>
			</div>
		{/each}
	</div>
	{#snippet footer()}
		<Button size="md" fullWidth disabled={!cleared || deleting.length > 0} onclick={onagain}>
			Publish again
		</Button>
	{/snippet}
</Modal>

<ConfirmDelete
	bind:open={confirming}
	title={`Delete ${photoCount(doomed.length)}?`}
	message="They are removed from your listings for good."
	onconfirm={confirmRemoval}
/>

<style>
	.groups {
		display: flex;
		flex-direction: column;
		gap: 28px;
	}
	p,
	h3 {
		margin: 0;
	}
	.lede {
		font-size: 16px;
		line-height: 1.45;
	}
	section {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}
	h3 {
		font-size: 16px;
		font-weight: 600;
		line-height: 1.3;
	}
	header p {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
		gap: 16px 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	img {
		width: 100%;
		aspect-ratio: 4 / 3;
		border-radius: 12px;
		background: var(--bg-sunken);
		object-fit: cover;
	}
	.place {
		overflow: hidden;
		font-size: 14px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.short {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		font-size: 15px;
	}
</style>
