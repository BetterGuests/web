<script lang="ts">
	import { Button, TextField } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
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
		wishlists
	} from '#lib/stays/wishlists.svelte.ts';
	import type { Wishlist } from '#lib/stays/types.ts';

	const WISHLIST_HREF = wishlistsHref();

	let open = $state(false);
	let name = $state('');
	let attempted = $state(false);

	const stayId = $derived(saveDialog.stayId ?? '');
	const clean = $derived(cleanWishlistName(name));
	const error = $derived(attempted && !clean ? 'Give your wishlist a name' : undefined);

	$effect(() => {
		loadWishlists();
	});

	$effect(() => {
		const { isOpen, session: _session } = saveDialog;
		open = isOpen;
		name = '';
		attempted = false;
	});

	function handleClose() {
		closeSaveToWishlist();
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

<Modal bind:open narrow title="Save to wishlist" onclose={handleClose}>
	<div class="content">
		{#if wishlists.items.length}
			<ul class="lists">
				{#each wishlists.items as list (list.id)}
					{@const included = isInWishlist(list.id, stayId)}
					<li>
						<button
							class="list"
							class:included
							type="button"
							aria-pressed={included}
							onclick={() => {
								choose(list);
							}}
						>
							<span class="meta">
								<span class="name">{list.name}</span>
								<span class="count">
									{list.stayIds.length}
									{list.stayIds.length === 1 ? 'stay' : 'stays'}
								</span>
							</span>
							<span class="mark" aria-hidden="true">
								{#if included}<Icon name="check" size={18} />{/if}
							</span>
							<span class="sr">{included ? 'Saved here, tap to remove' : 'Tap to save here'}</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}

		<form class="create" onsubmit={create} novalidate>
			<h3 class="heading">Create new wishlist</h3>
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
	</div>
</Modal>

<style>
	.content {
		display: flex;
		flex-direction: column;
		gap: 24px;
	}
	.lists {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.list {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		width: 100%;
		padding: 14px 16px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-input);
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			background-color var(--bg-hover-time) var(--bg-hover-ease),
			border-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.list:hover {
		background: var(--bg-sunken);
	}
	.list:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.list.included {
		border-color: var(--bg-ink);
	}
	.meta {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 2px;
	}
	.name {
		overflow: hidden;
		font-weight: 500;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.count {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.mark {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.create {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.heading {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: 20px;
		font-weight: 500;
		letter-spacing: -0.06em;
	}

	@media (prefers-reduced-motion: no-preference) {
		.list:active {
			transform: scale(var(--motion-press-scale));
		}
		.list {
			transition:
				background-color var(--bg-hover-time) var(--bg-hover-ease),
				border-color var(--bg-hover-time) var(--bg-hover-ease),
				transform var(--motion-press) var(--ease-out);
		}
		.mark :global(svg) {
			animation: bg-fade-in var(--motion-fast) var(--ease-out);
		}
	}
</style>
