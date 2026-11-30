<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Conversation } from '#lib/api/messages.ts';
	import NotificationBadge from '#lib/components/NotificationBadge.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import { hostCover } from '#lib/stays/hostCovers.svelte.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';

	interface Props {
		listings: readonly HostListing[];
		conversations: readonly Conversation[];
	}

	let { listings, conversations }: Props = $props();

	const activeId = $derived(page.params.listingId);
	const onOverview = $derived(page.url.pathname === resolve('/hosting'));

	const MOSAIC_CELLS = [0, 1, 2, 3];

	const unread = (listingId: string) =>
		conversations
			.filter((conversation) => conversation.role === 'host')
			.filter((conversation) => conversation.listingId === listingId)
			.reduce((total, conversation) => total + conversation.unreadCount, 0);
</script>

<nav class="rail" aria-label="Your listings">
	<ul use:dragScroll>
		<li>
			<a
				class="tile"
				class:active={onOverview}
				aria-current={onOverview ? 'page' : undefined}
				href={resolve('/hosting')}
				draggable="false"
			>
				<span class="face mosaic" aria-hidden="true">
					{#each MOSAIC_CELLS as cell (cell)}
						{@const listing = listings[cell]}
						{@const cover = listing ? hostCover(listing.id) : ''}
						<span class="cell">
							{#if cover}
								<img src={cover} alt="" draggable="false" />
							{/if}
						</span>
					{/each}
				</span>
				<span class="name">Overview</span>
			</a>
		</li>
		{#each listings as listing (listing.id)}
			{@const cover = hostCover(listing.id)}
			<li>
				<a
					class="tile"
					class:active={activeId === listing.id}
					aria-current={activeId === listing.id ? 'page' : undefined}
					href={resolve('/hosting/listings/[listingId]', { listingId: listing.id })}
					draggable="false"
				>
					<span class="face">
						{#if cover}
							<img class="photo" src={cover} alt="" draggable="false" />
						{:else}
							<img class="house" src="/icons/house.webp" alt="" draggable="false" />
						{/if}
						<span class="corner"><NotificationBadge count={unread(listing.id)} /></span>
					</span>
					<span class="name">{listing.title}</span>
				</a>
			</li>
		{/each}
		<li>
			<a class="tile" href={resolve('/hosting/new')} draggable="false">
				<span class="face glyph">
					<span class="plus" aria-hidden="true">+</span>
					<span>New listing</span>
				</span>
			</a>
		</li>
		<li>
			<a
				class="manage"
				aria-current={page.url.pathname === resolve('/hosting/listings') ? 'page' : undefined}
				href={resolve('/hosting/listings')}
				draggable="false">Manage listings</a
			>
		</li>
	</ul>
</nav>

<style>
	.rail {
		min-width: 0;
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		padding: 4px;
		list-style: none;
	}
	.tile {
		display: flex;
		flex-direction: column;
		gap: 6px;
		border-radius: 18px;
		color: var(--bg-ink-2);
		text-decoration: none;
	}
	.tile:focus-visible,
	.manage:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.face {
		position: relative;
		display: grid;
		place-items: center;
		aspect-ratio: 3 / 2;
		border: 2px solid transparent;
		border-radius: 18px;
		background: var(--bg-card);
	}
	.photo {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border-radius: 16px;
		object-fit: cover;
	}
	.house {
		width: 48%;
		height: auto;
	}
	.glyph {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		aspect-ratio: auto;
		min-height: 52px;
		color: var(--bg-ink);
		font-size: 14px;
	}
	.mosaic {
		box-sizing: border-box;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-template-rows: repeat(2, minmax(0, 1fr));
		place-items: stretch;
		gap: 3px;
		padding: 3px;
	}
	.cell {
		position: relative;
		overflow: hidden;
		border-radius: 8px;
		background: var(--bg-sunken);
	}
	.cell img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.plus {
		font-size: 22px;
		line-height: 1;
	}
	.corner {
		position: absolute;
		top: 6px;
		right: 6px;
	}
	.name {
		overflow: hidden;
		padding-inline: 4px;
		font-size: 13px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.active {
		color: var(--bg-ink);
		font-weight: 600;
	}
	.active .face {
		border-color: var(--bg-ink);
	}
	.manage {
		display: inline-block;
		padding: 4px 8px;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.manage[aria-current='page'] {
		color: var(--bg-ink);
		font-weight: 600;
	}
	@media (max-width: 900px) {
		ul {
			flex-direction: row;
			overflow-x: auto;
			scrollbar-width: none;
		}
		li {
			flex: 0 0 132px;
		}
		.glyph {
			flex-direction: column;
			aspect-ratio: 3 / 2;
			min-height: 0;
			text-align: center;
			font-size: 13px;
		}
		li:last-child {
			align-self: center;
		}
	}
</style>
