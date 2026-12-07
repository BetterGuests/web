<script lang="ts">
	import { untrack } from 'svelte';
	import { useClerkContext } from 'svelte-clerk/client';
	import { api } from '#lib/api/api.ts';
	import { readArray } from '#lib/api/json.ts';
	import { Button, TextField } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import { toStay } from '#lib/stays/stays.ts';
	import { wishlistCover } from '#lib/stays/wishlistCover.ts';
	import { wishlistsHref } from '#lib/stays/wishlistRoutes.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';
	import {
		saveDialog,
		closeSaveToWishlist,
		notifySaved
	} from '#lib/stays/saveToWishlist.svelte.ts';
	import {
		WISHLIST_NAME_MAX,
		addToWishlist,
		cleanWishlistName,
		createWishlist,
		isInWishlist,
		loadWishlists,
		removeFromWishlist,
		setWishlistAccount,
		wishlists
	} from '#lib/stays/wishlists.svelte.ts';
	import type { Wishlist } from '#lib/stays/types.ts';

	const WISHLIST_HREF = wishlistsHref();
	const CREATE_FORM_ID = 'create-wishlist';

	const ctx = useClerkContext();

	let open = $state(false);
	let creating = $state(false);
	let name = $state('');
	let attempted = $state(false);
	let photosByStay = $state.raw<Record<string, string | undefined>>({});

	const stayId = $derived(saveDialog.stayId ?? '');
	const clean = $derived(cleanWishlistName(name));
	const error = $derived(attempted && !clean ? 'Give your wishlist a name' : undefined);

	$effect(() => {
		setWishlistAccount(ctx.auth.userId);
	});

	$effect(() => {
		const { isOpen, session: _session } = saveDialog;
		open = isOpen;
		creating = false;
		name = '';
		attempted = false;
		if (isOpen) untrack(() => void loadCovers());
	});

	async function loadCovers() {
		if (!wishlists.items.some((list) => list.stayIds.length > 0)) return;
		try {
			const body = await api('/api/v1/listings');
			const stays = readArray(body, 'listings').map((listing) => toStay(listing));
			photosByStay = Object.fromEntries(stays.map((stay) => [stay.id, stay.cardPhotos[0]]));
		} catch {
			return;
		}
	}

	function handleClose() {
		closeSaveToWishlist();
	}

	function startCreating() {
		name = '';
		attempted = false;
		creating = true;
	}

	function stopCreating() {
		creating = false;
	}

	function choose(list: Wishlist) {
		if (isInWishlist(list.id, stayId)) {
			const undo = removeFromWishlist(list.id, stayId);
			showToast(`Removed from ${list.name}`, {
				tone: 'info',
				image: saveDialog.image ?? undefined,
				undo
			});
			return;
		}
		addToWishlist(list.id, stayId);
		finish(list.name);
	}

	function create(event: SubmitEvent) {
		event.preventDefault();
		attempted = true;
		if (!clean) return;
		const list = createWishlist(clean);
		if (!list) return;
		addToWishlist(list.id, stayId);
		finish(list.name);
	}

	function finish(listName: string) {
		showToast(`Saved to ${listName}`, {
			tone: 'info',
			image: saveDialog.image ?? undefined,
			check: true,
			action: { label: 'View wishlist', href: WISHLIST_HREF }
		});
		notifySaved();
		open = false;
	}
</script>

<svelte:window onfocus={loadWishlists} ononline={loadWishlists} />

{#snippet createButton()}
	<div class="foot-action">
		<Button fullWidth onclick={startCreating}>Create wishlist</Button>
	</div>
{/snippet}

{#snippet formButtons()}
	<div class="foot-action split">
		<Button variant="ghost" size="md" onclick={() => (open = false)}>Cancel</Button>
		<Button type="submit" form={CREATE_FORM_ID} variant="dark" size="md">Create</Button>
	</div>
{/snippet}

<Modal
	bind:open
	sheet
	compact={creating}
	title={creating ? 'Create wishlist' : 'Save to wishlist'}
	onclose={handleClose}
	onback={creating ? stopCreating : undefined}
	footer={creating ? formButtons : createButton}
>
	{#if creating}
		<form id={CREATE_FORM_ID} onsubmit={create} novalidate>
			<TextField
				label="Name"
				bind:value={name}
				maxlength={WISHLIST_NAME_MAX}
				required
				autocomplete="off"
				{error}
				helper={`${name.length}/${WISHLIST_NAME_MAX} characters`}
			/>
		</form>
	{:else}
		<ul class="grid">
			{#each wishlists.items as list (list.id)}
				{@const included = isInWishlist(list.id, stayId)}
				{@const cover = wishlistCover(list.stayIds, photosByStay)}
				<li>
					<button
						class="list"
						type="button"
						aria-pressed={included}
						onclick={() => {
							choose(list);
						}}
					>
						<span class="cover">
							{#if cover}
								<img src={cover} alt="" decoding="async" />
							{:else}
								<Icon name="bookmark" size={48} />
							{/if}
							{#if included}
								<span class="mark" aria-hidden="true"><Icon name="check" size={18} /></span>
							{/if}
						</span>
						<span class="name">{list.name}</span>
						<span class="count">{list.stayIds.length} saved</span>
						<span class="sr">{included ? 'Saved here, tap to remove' : 'Tap to save here'}</span>
					</button>
				</li>
			{:else}
				<li>
					<button class="list" type="button" onclick={startCreating}>
						<span class="cover"><Icon name="bookmark" size={48} /></span>
						<span class="name">Your first wishlist</span>
						<span class="count">0 saved</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</Modal>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-content: start;
		gap: 24px 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.list:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
		border-radius: var(--bg-radius-photo);
		corner-shape: var(--bg-corner);
	}
	.cover {
		position: relative;
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		margin-bottom: 8px;
		overflow: hidden;
		border-radius: var(--bg-radius-photo);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		box-shadow: var(--bg-shadow-raised);
		color: var(--bg-ink-3);
	}
	.cover img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.mark {
		position: absolute;
		right: 10px;
		bottom: 10px;
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: var(--bg-shadow-raised);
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
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.foot-action {
		padding-block: 8px;
	}
	.split {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.list {
			transition: transform var(--motion-press) var(--ease-out);
		}
		.list:active {
			transform: scale(var(--motion-press-scale));
		}
		.mark {
			animation: bg-fade-in var(--motion-fast) var(--ease-out);
		}
	}
</style>
