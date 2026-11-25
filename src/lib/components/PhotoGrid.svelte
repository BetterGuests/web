<script lang="ts">
	import { Button } from '#lib/brand/index.ts';
	import HostIcon from '#lib/components/HostIcon.svelte';
	import { MAX_PHOTOS, PHOTO_TYPES } from '#lib/stays/listingMedia.ts';

	interface Props {
		photos: readonly { readonly id: string; readonly url: string; readonly altText: string }[];
		uploading: boolean;
		removing: string;
		onadd: (files: File[]) => void;
		onremove: (photoId: string) => void;
	}

	let { photos, uploading, removing, onadd, onremove }: Props = $props();

	let dragging = $state(false);

	const full = $derived(photos.length >= MAX_PHOTOS);
	const closed = $derived(uploading || full);

	function pick(event: Event & { currentTarget: HTMLInputElement }) {
		const files = [...(event.currentTarget.files ?? [])];
		event.currentTarget.value = '';
		onadd(files);
	}

	function hover(event: DragEvent) {
		event.preventDefault();
		dragging = !closed;
	}

	function leave() {
		dragging = false;
	}

	function drop(event: DragEvent) {
		event.preventDefault();
		dragging = false;
		if (!closed) onadd([...(event.dataTransfer?.files ?? [])]);
	}
</script>

<ul class="grid" class:empty={!photos.length}>
	{#each photos as photo, index (photo.id)}
		<li class="photo">
			<img src={photo.url} alt={photo.altText || `Listing photo ${index + 1}`} />
			{#if index === 0}<span class="cover">Cover</span>{/if}
			<Button
				variant="danger"
				size="sm"
				loading={removing === photo.id}
				disabled={!!removing}
				onclick={() => {
					onremove(photo.id);
				}}
			>
				Remove
			</Button>
		</li>
	{/each}
	{#if !full}
		<li class="slot">
			<label class="drop" class:dragging ondragover={hover} ondragleave={leave} ondrop={drop}>
				<input
					type="file"
					multiple
					accept={PHOTO_TYPES.join(',')}
					disabled={closed}
					onchange={pick}
				/>
				<span class="plus" aria-hidden="true"
					>{#if uploading}…{:else}+{/if}</span
				>
				<span>{uploading ? 'Uploading and checking' : 'Add photos'}</span>
				{#if !photos.length}<HostIcon name="house" size={40} />{/if}
			</label>
		</li>
	{/if}
</ul>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.empty .slot {
		grid-column: 1 / -1;
	}
	.photo {
		position: relative;
		min-width: 0;
	}
	img {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 3;
		border-radius: 18px;
		background: var(--bg-card);
		object-fit: cover;
	}
	.cover {
		position: absolute;
		top: 8px;
		left: 8px;
		padding: 4px 10px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ground);
		font-size: 12px;
		font-weight: 500;
	}
	.photo :global(.bg-button) {
		position: absolute;
		right: 8px;
		bottom: 8px;
	}
	.drop {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6px;
		box-sizing: border-box;
		height: 100%;
		min-height: 120px;
		padding: 16px;
		border: 1.5px dashed var(--bg-ink-3);
		border-radius: 18px;
		color: var(--bg-ink-2);
		font-size: 14px;
		text-align: center;
		cursor: pointer;
	}
	.empty .drop {
		min-height: 240px;
	}
	.drop.dragging {
		border-color: var(--bg-accent);
		background: var(--bg-card);
	}
	.drop:has(input:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.plus {
		font-size: 28px;
		line-height: 1;
	}
	@media (min-width: 721px) {
		.grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.drop {
			transition: scale var(--spring-bouncy-time) var(--spring-bouncy);
		}
		.drop.dragging {
			scale: 1.03;
		}
		.photo {
			animation: photo-land var(--spring-bouncy-time) var(--spring-bouncy) backwards;
		}
	}
	@keyframes photo-land {
		from {
			opacity: 0;
			scale: 0.85;
		}
	}
</style>
