<script lang="ts">
	import type { PageProps } from './$types';
	import type { Stay } from '#lib/stays/types.ts';
	import { goto, refreshAll } from '$app/navigation';
	import { useClerkContext } from 'svelte-clerk/client';
	import { Button, ListingCardSkeleton, StayTile, TextField, Skeleton } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import { guestDiscountPercent } from '#lib/stays/guestDiscounts.svelte.ts';
	import { tileFields } from '#lib/stays/stayPricing.ts';
	import { wishlistsHref } from '#lib/stays/wishlistRoutes.ts';
	import { wishlistView, type WishlistStaysPhase } from '#lib/stays/wishlistView.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';
	import {
		WISHLIST_NAME_MAX,
		cleanWishlistName,
		deleteWishlist,
		loadWishlists,
		refreshWishlists,
		removeFromWishlist,
		renameWishlist,
		wishlists
	} from '#lib/stays/wishlists.svelte.ts';
	import { swipeDismiss } from '#lib/ui/swipeDismiss.ts';

	let { data }: PageProps = $props();

	const ctx = useClerkContext();
	const signedIn = $derived(Boolean(ctx.auth.userId));

	const list = $derived(wishlists.items.find((item) => item.id === data.id));
	let loadedStays = $state<Stay[]>([]);
	let phase = $state<WishlistStaysPhase>('loading');
	let failure = $state.raw<unknown>(null);
	let deleted = false;
	const staysById = $derived(Object.fromEntries(loadedStays.map((stay) => [stay.id, stay])));
	const stays = $derived(
		(list?.stayIds ?? []).map((id) => staysById[id]).filter((stay) => stay !== undefined)
	);
	const view = $derived(
		wishlistView({
			known: signedIn && (wishlists.synced || list !== undefined),
			savedCount: list?.stayIds.length,
			phase,
			shownCount: stays.length
		})
	);

	let settingsOpen = $state(false);
	let renameOpen = $state(false);
	let deleteOpen = $state(false);
	let name = $state('');
	const clean = $derived(cleanWishlistName(name));
	const canSave = $derived(!!clean && clean !== list?.name);

	$effect(() => {
		loadWishlists();
	});

	$effect(() => {
		let current = true;
		phase = 'loading';
		data.stays.then(
			(loaded) => {
				if (!current) return;
				loadedStays = loaded;
				phase = 'ready';
			},
			(error: unknown) => {
				if (!current) return;
				failure = error;
				phase = 'failed';
			}
		);
		return () => {
			current = false;
		};
	});

	$effect(() => {
		if (view === 'missing' && !deleted) void goto(wishlistsHref(), { replace: true });
	});

	function goBack() {
		if (window.history.length > 1) window.history.back();
		else void goto(wishlistsHref());
	}

	function openRename() {
		name = list?.name ?? '';
		settingsOpen = false;
		renameOpen = true;
	}

	function openDelete() {
		settingsOpen = false;
		deleteOpen = true;
	}

	function rename(event: SubmitEvent) {
		event.preventDefault();
		if (!list || !canSave) return;
		renameWishlist(list.id, clean);
		renameOpen = false;
	}

	function remove() {
		if (!list) return;
		const removed = list.name;
		const image = list.stayIds.map((id) => staysById[id]?.cardPhotos[0]).find(Boolean);
		deleted = true;
		const undo = deleteWishlist(list.id);
		deleteOpen = false;
		showToast(`Deleted ${removed}`, { tone: 'info', image, undo });
		void goto(wishlistsHref());
	}

	async function share() {
		if (!list) return;
		settingsOpen = false;
		const lines = stays.map((stay) => `${stay.title}: ${location.origin}/stays/${stay.id}`);
		const text = [list.name, ...lines].join('\n');
		try {
			if (typeof navigator.share === 'function') await navigator.share({ title: list.name, text });
			else {
				await navigator.clipboard.writeText(text);
				showToast('Wishlist copied to your clipboard', { tone: 'info' });
			}
		} catch {
			return;
		}
	}

	function unsave(stayId: string) {
		if (!list) return;
		const undo = removeFromWishlist(list.id, stayId);
		showToast(`Removed from ${list.name}`, {
			tone: 'info',
			image: staysById[stayId]?.cardPhotos[0],
			undo
		});
	}
</script>

<svelte:head>
	<title>{list ? `${list.name} · Better Guests` : 'Wishlist · Better Guests'}</title>
</svelte:head>

<div class="page" {@attach swipeDismiss({ ondismiss: goBack, page: true })}>
	<SiteBarSlot hideOnMobile />

	<main class="main">
		{#if signedIn && !list && wishlists.failure}
			<ProblemScreen error={wishlists.failure} onretry={refreshWishlists} />
		{:else if !signedIn || !wishlists.loaded || !list}
			<div aria-hidden="true">
				<Skeleton width="44px" height="44px" radius="999px" />
			</div>
			<Skeleton width="220px" height="36px" radius="10px" />
			<div class="grid bg-state-fill" aria-busy="true">
				{#each [0, 1] as placeholder (placeholder)}
					<ListingCardSkeleton />
				{/each}
			</div>
		{:else}
			<div class="bar">
				<button type="button" class="round" aria-label="Back" onclick={goBack}>
					<Icon name="back" size={22} />
				</button>
				<div class="tools">
					<button type="button" class="round" aria-label="Share wishlist" onclick={share}>
						<Icon name="share" size={22} />
					</button>
					<button
						type="button"
						class="round"
						aria-label="Wishlist settings"
						onclick={() => (settingsOpen = true)}
					>
						<Icon name="more" size={26} />
					</button>
				</div>
			</div>

			<header class="head">
				<h1 class="serif">{list.name}</h1>
			</header>

			{#if view === 'loading'}
				<div class="grid bg-state-fill" aria-busy="true">
					{#each list.stayIds.slice(0, 4) as pending (pending)}
						<ListingCardSkeleton />
					{/each}
				</div>
			{:else if view === 'failed'}
				<ProblemScreen error={failure} onretry={refreshAll} />
			{:else if view === 'empty'}
				<section class="missing bg-state-fill">
					<h2>Nothing saved here yet</h2>
					<Button href="/">Find a stay</Button>
				</section>
			{:else}
				<ul class="grid">
					{#each stays as stay, index (stay.id)}
						<li>
							<StayTile
								href={`/stays/${stay.id}`}
								title={stay.title}
								{...tileFields(stay, guestDiscountPercent(stay.id))}
								favorite
								onfavoritetoggle={() => {
									unsave(stay.id);
								}}
								loading={index < 4 ? 'eager' : 'lazy'}
							/>
						</li>
					{/each}
				</ul>
			{/if}
		{/if}
	</main>
</div>

<Modal bind:open={settingsOpen} narrow title="Settings">
	<ul class="actions">
		<li>
			<button type="button" class="action" onclick={openRename}>
				<Icon name="pencil" size={22} />
				<span>Rename</span>
				<Icon name="chevron" size={18} />
			</button>
		</li>
		<li>
			<button type="button" class="action destructive" onclick={openDelete}>
				<Icon name="trash" size={22} />
				<span>Delete</span>
				<Icon name="chevron" size={18} />
			</button>
		</li>
	</ul>
</Modal>

<Modal
	bind:open={renameOpen}
	narrow
	title="Rename wishlist"
	onback={() => {
		renameOpen = false;
		settingsOpen = true;
	}}
>
	<form class="form" onsubmit={rename} novalidate>
		<TextField
			label="Name"
			bind:value={name}
			maxlength={WISHLIST_NAME_MAX}
			required
			autocomplete="off"
			helper={`${name.length}/${WISHLIST_NAME_MAX} characters`}
		/>
		<div class="buttons">
			<Button variant="ghost" onclick={() => (renameOpen = false)}>Cancel</Button>
			<Button type="submit" disabled={!canSave}>Save</Button>
		</div>
	</form>
</Modal>

<ConfirmDelete
	bind:open={deleteOpen}
	title="Delete wishlist?"
	message="The wishlist is deleted. Saved stays are not."
	onconfirm={remove}
/>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.page {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
	}
	.main {
		display: flex;
		flex-direction: column;
		gap: 24px;
		box-sizing: border-box;
		width: 100%;
		max-width: none;
		padding: 16px var(--bg-page-x) calc(140px + env(safe-area-inset-bottom));
	}
	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-inline: -11px;
	}
	.round {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
	}
	.round:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.round:hover {
			background: var(--bg-sunken);
		}
	}
	.head {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.serif {
		font-family: var(--bg-sans);
		font-weight: 500;
		font-optical-sizing: auto;
		letter-spacing: -0.06em;
	}
	h1 {
		margin: 0;
		font-size: clamp(36px, 5vw, 56px);
		line-height: 1.05;
	}
	.tools {
		display: flex;
		align-items: center;
		gap: 0;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--stay-column), 1fr));
		gap: 24px var(--stay-column-gap);
		margin: 24px 0 0;
		padding: 0;
		list-style: none;
		align-content: start;
	}
	.missing {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 24px;
		max-width: 520px;
		padding-top: 24px;
	}
	.missing h2 {
		margin: 0;
		font-size: 24px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.actions {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.actions li + li {
		border-top: 1px solid var(--bg-hairline);
	}
	.action {
		display: flex;
		align-items: center;
		gap: 16px;
		width: 100%;
		padding: 22px 0;
		border: 0;
		background: none;
		color: var(--bg-ink);
		font: inherit;
		font-size: 17px;
		text-align: left;
		cursor: pointer;
	}
	.action.destructive {
		margin-top: 12px;
		padding-inline: 18px;
		border-radius: var(--bg-radius-pill);
		box-shadow: inset 0 0 0 1.5px var(--bg-error);
		color: var(--bg-error);
	}
	.action span {
		flex: 1 1 auto;
	}
	.action:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.form {
		display: flex;
		flex-direction: column;
		gap: 24px;
	}
	.buttons {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
</style>
