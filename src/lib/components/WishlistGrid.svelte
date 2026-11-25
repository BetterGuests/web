<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Stay, Wishlist } from '#lib/stays/types.ts';
	import { Button, TextField } from '#lib/brand/index.ts';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import {
		WISHLIST_NAME_MAX,
		cleanWishlistName,
		createWishlist,
		wishlists
	} from '#lib/stays/wishlists.svelte.ts';

	const COLLAGE_MIN_PHOTOS = 4;
	const PLACEHOLDER_COUNT = 4;

	interface Props {
		stays: readonly Stay[];
		loading?: boolean;
	}

	let { stays, loading = false }: Props = $props();

	const photosByStay = $derived(Object.fromEntries(stays.map((stay) => [stay.id, stay.photos[0]])));
	const busy = $derived(loading || !wishlists.loaded);

	let createOpen = $state(false);
	let name = $state('');
	let attempted = $state(false);
	const clean = $derived(cleanWishlistName(name));
	const error = $derived(attempted && !clean ? 'Give your wishlist a name' : undefined);

	function coverOf(list: Wishlist) {
		const photos = list.stayIds.map((id) => photosByStay[id]).filter(Boolean);
		if (photos.length >= COLLAGE_MIN_PHOTOS) return photos.slice(0, COLLAGE_MIN_PHOTOS);
		return photos.slice(0, 1);
	}

	function openCreate() {
		name = '';
		attempted = false;
		createOpen = true;
	}

	function create(event: SubmitEvent) {
		event.preventDefault();
		attempted = true;
		if (!clean) return;
		createWishlist(clean);
		createOpen = false;
	}
</script>

<section id="wishlists-list" class="wishlists" aria-label="Wishlists">
	{#if busy}
		<div class="grid" aria-busy="true">
			{#each Array.from({ length: PLACEHOLDER_COUNT }, (_, index) => index) as placeholder (placeholder)}
				<div class="skeleton" aria-hidden="true"></div>
			{/each}
		</div>
	{:else if wishlists.items.length === 0}
		<ProfileEmpty
			image="/icons/oak-leaf.png"
			title="Save your favorites in one place"
			message="Tap the bookmark as you browse to save stays to a wishlist."
			actionLabel="Start exploring"
			href="/"
		/>
	{:else}
		<ul class="grid">
			{#each wishlists.items as list (list.id)}
				{@const cover = coverOf(list)}
				<li>
					<a class="list" href={resolve('/saved/[id]', { id: list.id })}>
						<span class="cover" class:collage={cover.length > 1}>
							{#if cover.length === 0}
								<span class="empty" aria-hidden="true"><Icon name="bookmark" size={36} /></span>
							{:else}
								{#each cover as url, index (index)}
									<img src={url} alt="" loading="lazy" decoding="async" />
								{/each}
							{/if}
						</span>
						<span class="name">{list.name}</span>
						<span class="count">{list.stayIds.length} saved</span>
					</a>
				</li>
			{/each}
			<li class="add-item">
				<button type="button" class="add" onclick={openCreate}>
					<span class="add-cover"><Icon name="plus" size={32} /></span>
					<span class="name">Create wishlist</span>
				</button>
			</li>
		</ul>
	{/if}
</section>

<Modal bind:open={createOpen} narrow title="Create wishlist">
	<form class="create" onsubmit={create} novalidate>
		<TextField
			label="Name"
			bind:value={name}
			maxlength={WISHLIST_NAME_MAX}
			required
			autocomplete="off"
			{error}
			helper={`${name.length}/${WISHLIST_NAME_MAX}`}
		/>
		<Button type="submit" fullWidth>Create</Button>
	</form>
</Modal>

<style>
	.wishlists {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.add {
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.add-cover {
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		margin-bottom: 8px;
		border: 1.5px dashed color-mix(in srgb, var(--bg-ink) 22%, transparent);
		border-radius: var(--bg-radius-photo);
		color: var(--bg-ink-3);
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			border-color var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.add:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
		border-radius: var(--bg-radius-photo);
	}
	@media (hover: hover) {
		.add:hover .add-cover {
			border-color: color-mix(in srgb, var(--bg-ink) 40%, transparent);
			background: var(--bg-sunken);
			color: var(--bg-ink-2);
		}
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 160px), 1fr));
		gap: 24px 20px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 4px;
		color: inherit;
		text-decoration: none;
	}
	.cover {
		position: relative;
		display: grid;
		aspect-ratio: 1;
		margin-bottom: 8px;
		overflow: hidden;
		border-radius: var(--bg-radius-photo);
		background: var(--bg-sunken);
		box-shadow: var(--bg-shadow-raised);
	}
	.cover.collage {
		grid-template-columns: 1fr 1fr;
		grid-template-rows: 1fr 1fr;
		gap: 2px;
	}
	.cover img {
		display: block;
		width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: cover;
	}
	.empty {
		display: grid;
		place-items: center;
		color: var(--bg-ink-3);
	}
	.name {
		overflow: hidden;
		font-size: 16px;
		font-weight: 600;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.count {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.list:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
		border-radius: var(--bg-radius-photo);
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.cover img {
			transition: scale var(--bg-card-time) var(--bg-card-ease);
		}
		.list:hover .cover img {
			scale: 1.04;
		}
	}
	.skeleton {
		aspect-ratio: 1;
		border-radius: var(--bg-radius-photo);
		background: var(--bg-sunken);
	}
	.create {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
</style>
