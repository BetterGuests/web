<script lang="ts">
	import { onMount, tick, type Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import type { Stay, Wishlist } from '#lib/stays/types.ts';
	import { Button, TextField } from '#lib/brand/index.ts';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import CardMenu from '#lib/components/CardMenu.svelte';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import CreateCard from '#lib/components/CreateCard.svelte';
	import SelectionControls from '#lib/components/SelectionControls.svelte';
	import SelectMark from '#lib/components/SelectMark.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import {
		WISHLIST_NAME_MAX,
		cleanWishlistName,
		createWishlist,
		deleteWishlist,
		refreshWishlists,
		renameWishlist,
		wishlists
	} from '#lib/stays/wishlists.svelte.ts';
	import { dustAway } from '#lib/ui/dustAway.ts';
	import { armSandSound } from '#lib/ui/sandSound.ts';
	import { toggleAll, toggleOne } from '#lib/ui/selection.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const COLLAGE_MIN_PHOTOS = 4;
	const PLACEHOLDER_COUNT = 4;

	interface Props {
		stays: readonly Stay[];
		loading?: boolean;
		heading: Snippet;
	}

	let { stays, loading = false, heading }: Props = $props();

	const photosByStay = $derived(
		Object.fromEntries(stays.map((stay) => [stay.id, stay.cardPhotos[0]]))
	);
	onMount(armSandSound);

	const busy = $derived(loading || !wishlists.loaded);

	let createOpen = $state(false);
	let name = $state('');
	let attempted = $state(false);
	const clean = $derived(cleanWishlistName(name));
	const error = $derived(attempted && !clean ? 'Give your wishlist a name' : undefined);

	let selecting = $state(false);
	let editing = $state(false);
	let selected = $state<string[]>([]);
	let doomed = $state<string[]>([]);
	let grid = $state<HTMLElement>();
	let confirming = $state(false);
	let renaming = $state('');
	let renameOpen = $state(false);
	let newName = $state('');
	let renameSource = $state.raw<HTMLElement>();
	const ids = $derived(wishlists.items.map((list) => list.id));
	const cleanNew = $derived(cleanWishlistName(newName));
	const doomedTitle = $derived(doomed.length === 1 ? 'Delete wishlist?' : 'Delete wishlists?');

	function ask(targets: string[]) {
		doomed = targets;
		confirming = true;
	}

	function toggleSelecting() {
		selecting = !selecting;
		editing = false;
		selected = [];
	}

	function toggleEditing() {
		editing = !editing;
		selecting = false;
		selected = [];
	}

	function openRename(list: Wishlist) {
		renameSource =
			grid?.querySelector<HTMLElement>(`[data-list-id="${CSS.escape(list.id)}"]`) ?? undefined;
		renaming = list.id;
		newName = list.name;
		renameOpen = true;
	}

	function rename(event: SubmitEvent) {
		event.preventDefault();
		if (!cleanNew) return;
		renameWishlist(renaming, cleanNew);
		renameOpen = false;
	}

	async function destroy() {
		const targets = doomed;
		const count = targets.length;
		const image = targets
			.map((listId) => wishlists.items.find((list) => list.id === listId))
			.flatMap((list) => (list ? coverOf(list) : []))[0];
		doomed = [];
		selected = [];
		selecting = false;
		editing = false;
		confirming = false;
		const cards = [...(grid?.querySelectorAll<HTMLElement>('[data-list-id]') ?? [])].filter(
			(card) => targets.includes(card.dataset.listId ?? '')
		);
		const commit = async () => {
			const undos = targets.map((listId) => deleteWishlist(listId)).reverse();
			showToast(count === 1 ? 'Wishlist deleted' : `${count} wishlists deleted`, {
				tone: 'info',
				image,
				undo: () => {
					for (const undo of undos) undo();
				}
			});
			await tick();
		};
		if (grid && cards.length) await dustAway(cards, grid, commit);
		else await commit();
	}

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
	<header class="head">
		{@render heading()}
		{#if !busy && wishlists.items.length > 0}
			<div class="actions">
				{#if editing}
					<Button variant="secondary" size="sm" aria-pressed="true" onclick={toggleEditing}>
						Done
					</Button>
				{:else}
					<SelectionControls
						active={selecting}
						count={selected.length}
						total={wishlists.items.length}
						ontoggle={toggleSelecting}
						onall={() => (selected = toggleAll(selected, ids))}
						ondelete={() => {
							ask([...selected]);
						}}
					/>
					{#if !selecting}
						<Button variant="secondary" size="sm" aria-pressed="false" onclick={toggleEditing}>
							Edit
						</Button>
					{/if}
				{/if}
			</div>
		{/if}
	</header>
	{#if wishlists.failure && !wishlists.loaded}
		<ProblemScreen error={wishlists.failure} onretry={refreshWishlists} />
	{:else if busy}
		<div class="grid" aria-busy="true">
			{#each Array.from({ length: PLACEHOLDER_COUNT }, (_, index) => index) as placeholder (placeholder)}
				<div class="skeleton" aria-hidden="true"></div>
			{/each}
		</div>
	{:else if wishlists.items.length === 0}
		<ProfileEmpty
			image="/icons/oak-leaf.png"
			title="No wishlists yet"
			actionLabel="Find a stay"
			href="/"
		/>
	{:else}
		<ul class="grid" bind:this={grid}>
			{#each wishlists.items as list (list.id)}
				{@const cover = coverOf(list)}
				<li class="card" class:jiggle={selecting || editing} data-list-id={list.id}>
					<svelte:element
						this={editing ? 'button' : 'a'}
						class="list"
						type={editing ? 'button' : undefined}
						href={editing ? undefined : resolve('/saved/[id]', { id: list.id })}
						aria-label={editing ? `Rename ${list.name}` : undefined}
						role={editing ? 'button' : 'link'}
						onclick={editing
							? () => {
									openRename(list);
								}
							: undefined}
					>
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
					</svelte:element>
					{#if selecting}
						<SelectMark
							label={list.name}
							selected={selected.includes(list.id)}
							onclick={() => (selected = toggleOne(selected, list.id))}
						/>
					{:else if editing}
						<div class="menu-spot">
							<button
								type="button"
								class="remove"
								aria-label={`Delete ${list.name}`}
								onclick={() => {
									ask([list.id]);
								}}
							>
								<Icon name="close" size={18} />
							</button>
						</div>
					{:else}
						<div class="menu-spot">
							<CardMenu
								label={list.name}
								editLabel="Rename"
								onedit={() => {
									openRename(list);
								}}
								ondelete={() => {
									ask([list.id]);
								}}
							/>
						</div>
					{/if}
				</li>
			{/each}
			<li>
				<CreateCard label="Create wishlist" onclick={openCreate} />
			</li>
		</ul>
	{/if}
</section>

<ConfirmDelete
	bind:open={confirming}
	title={doomedTitle}
	message="This cannot be undone. Saved stays are not deleted."
	onconfirm={destroy}
/>

<Modal bind:open={renameOpen} origin={() => renameSource} title="Rename wishlist">
	<form class="create" onsubmit={rename} novalidate>
		<TextField
			label="Name"
			bind:value={newName}
			maxlength={WISHLIST_NAME_MAX}
			required
			autocomplete="off"
			helper={`${newName.length}/${WISHLIST_NAME_MAX}`}
		/>
		<Button type="submit" fullWidth disabled={!cleanNew}>Save</Button>
	</form>
</Modal>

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
		gap: 16px;
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 36px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 8px;
	}
	.remove {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--bg-glass);
		backdrop-filter: blur(18px) saturate(1.4);
		color: #1f1b16;
		cursor: pointer;
	}
	.remove:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	:global(:root[data-theme='dark']) .remove {
		color: #ffffff;
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .remove {
			color: #ffffff;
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
	.card {
		position: relative;
		align-self: start;
	}
	.menu-spot {
		position: absolute;
		top: 8px;
		right: 8px;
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
		corner-shape: var(--bg-corner);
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
		corner-shape: var(--bg-corner);
	}
	button.list {
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	@media (prefers-reduced-motion: reduce) {
		.card.jiggle .cover {
			outline: 2px solid var(--bg-ink-3);
			outline-offset: 3px;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.card.jiggle {
			animation: jiggle 0.26s ease-in-out infinite alternate;
		}
		.card.jiggle:nth-child(2n) {
			animation-duration: 0.3s;
			animation-direction: alternate-reverse;
		}
		.card.jiggle:nth-child(3n) {
			animation-delay: -0.11s;
		}
		.card.jiggle:nth-child(5n) {
			animation-delay: -0.19s;
		}
		@keyframes jiggle {
			from {
				rotate: -1.2deg;
			}
			to {
				rotate: 1.2deg;
			}
		}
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
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
	}
	.create {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	@media (hover: hover) {
		.menu-spot {
			opacity: 0;
			transition: opacity var(--bg-hover-time) var(--bg-hover-ease);
		}
		.card.jiggle .menu-spot,
		.card:hover .menu-spot,
		.menu-spot:focus-within,
		.menu-spot:has(:global([aria-expanded='true'])) {
			opacity: 1;
		}
	}
</style>
