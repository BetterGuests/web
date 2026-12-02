<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Conversation } from '#lib/api/messages.ts';
	import Icon from '#lib/components/Icon.svelte';
	import NotificationBadge from '#lib/components/NotificationBadge.svelte';
	import { dragScroll } from '#lib/dragScroll.ts';
	import { hostCover } from '#lib/stays/hostCovers.svelte.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';

	interface Props {
		listings: readonly HostListing[];
		conversations: readonly Conversation[];
		stayListingId?: string;
	}

	let { listings, conversations, stayListingId }: Props = $props();

	const activeId = $derived(page.params.listingId ?? stayListingId);
	const onOverview = $derived(page.url.pathname === resolve('/hosting'));
	const managing = $derived(page.url.pathname === resolve('/hosting/listings'));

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
				class="tile action"
				class:active={onOverview}
				aria-current={onOverview ? 'page' : undefined}
				href={resolve('/hosting')}
				draggable="false"
			>
				<span class="face"><Icon name="grid" size={22} /></span>
				<span class="name">All</span>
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
			<a class="tile action" href={resolve('/hosting/new')} draggable="false">
				<span class="face"><Icon name="plus" size={22} /></span>
				<span class="name">New listing</span>
			</a>
		</li>
		<li>
			<a
				class="tile action"
				class:active={managing}
				aria-current={managing ? 'page' : undefined}
				href={resolve('/hosting/listings')}
				draggable="false"
			>
				<span class="face"><Icon name="sliders" size={22} /></span>
				<span class="name">Manage<span class="rest">&nbsp;listings</span></span>
			</a>
		</li>
	</ul>
</nav>

<style>
	.rail {
		min-width: 0;
	}
	ul {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		margin: 0;
		padding: 4px;
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
	}
	li {
		flex: 0 0 80px;
		min-width: 0;
	}
	.tile {
		display: flex;
		flex-direction: column;
		gap: 6px;
		border-radius: var(--bg-radius-card);
		color: var(--bg-ink-2);
		text-decoration: none;
	}
	.tile:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.face {
		position: relative;
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		border: 2px solid transparent;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
	}
	.photo {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border-radius: 14px;
		object-fit: cover;
	}
	.house {
		width: 56%;
		height: auto;
	}
	.action .face {
		background: var(--bg-sunken);
	}
	.action.active .face {
		box-shadow: inset 0 0 0 2px var(--bg-ink);
	}
	.corner {
		position: absolute;
		top: 2px;
		right: 2px;
	}
	.name {
		overflow: hidden;
		font-size: 12px;
		text-align: center;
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
	.rest {
		display: none;
	}
	@media (min-width: 900px) {
		ul {
			gap: 14px;
		}
		li {
			flex-basis: 92px;
		}
	}
</style>
