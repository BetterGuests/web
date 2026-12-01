<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '#lib/brand/index.ts';
	import ConversationList from '#lib/components/ConversationList.svelte';
	import HostStayRow from '#lib/components/HostStayRow.svelte';
	import ListingCalendar from '#lib/components/ListingCalendar.svelte';
	import ListingToolSheet from '#lib/components/ListingToolSheet.svelte';
	import PanelEmpty from '#lib/components/PanelEmpty.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import type { BlockedDates } from '#lib/stays/calendarSync.ts';
	import { hostCover } from '#lib/stays/hostCovers.svelte.ts';
	import { localDay, todayBoard } from '#lib/stays/hostDashboard.ts';
	import { getHostHub } from '#lib/stays/hostHub.ts';
	import type { ListingTool } from '#lib/stays/listingTools.ts';
	import { openFromClick, showListingTool } from '#lib/ui/toolSheet.ts';

	const hub = getHostHub();
	const today = localDay(new Date());

	const listingId = $derived(page.params.listingId ?? '');
	const listing = $derived(hub.listings.find((entry) => entry.id === listingId));
	const cover = $derived(listing ? hostCover(listing.id) : '');
	const bookings = $derived(hub.bookings.filter((booking) => booking.listingId === listingId));
	const board = $derived(todayBoard(bookings, today));
	const current = $derived([
		...board.arriving,
		...board.staying,
		...board.leaving,
		...board.upcoming.toSorted((a, b) => a.startsOn.localeCompare(b.startsOn))
	]);
	const conversations = $derived(
		hub.conversations.filter(
			(conversation) => conversation.role === 'host' && conversation.listingId === listingId
		)
	);

	const links = $derived.by((): { label: string; href: string; tool?: ListingTool }[] => {
		const params = { listingId };
		return [
			listing?.published
				? { label: 'View', href: resolve('/stays/[id]', { id: listingId }) }
				: {
						label: 'Publish',
						href: resolve('/hosting/listings/[listingId]/publish', params)
					},
			{
				label: 'Photos',
				tool: 'photos',
				href: resolve('/hosting/listings/[listingId]/photos', params)
			},
			{
				label: 'Price',
				tool: 'price',
				href: resolve('/hosting/listings/[listingId]/price', params)
			},
			{
				label: 'Arrival',
				tool: 'arrival',
				href: resolve('/hosting/listings/[listingId]/arrival', params)
			},
			{
				label: 'Welcome',
				tool: 'welcome',
				href: resolve('/hosting/listings/[listingId]/welcome', params)
			},
			{
				label: 'Automatic messages',
				tool: 'messages',
				href: resolve('/hosting/listings/[listingId]/messages', params)
			}
		];
	});

	function openLink(event: MouseEvent, tool: ListingTool | undefined) {
		if (tool) openFromClick(event, { listingId, tool });
	}
</script>

<svelte:head>
	<title>{listing?.title ?? 'Listing'} · Hosting · Better Guests</title>
</svelte:head>

{#if !listing}
	<ProfileEmpty
		image="/icons/house.webp"
		title="Listing not found"
		message="It may have been deleted."
		actionLabel="Go to overview"
		href={resolve('/hosting')}
	/>
{:else}
	<header class="banner" class:bare={!cover}>
		{#if cover}
			<img src={cover} alt="" draggable="false" />
		{/if}
		<h1>{listing.title}</h1>
	</header>

	<nav class="links" aria-label="Manage {listing.title}">
		{#each links as link (link.label)}
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				href={link.href}
				onclick={(event) => {
					openLink(event, link.tool);
				}}>{link.label}</a
			>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{/each}
	</nav>

	{#if board.requests.length > 0}
		<HostStayRow title="Booking requests" stays={board.requests} showListing={false} />
	{/if}
	{#if current.length > 0}
		<HostStayRow title="Stays" stays={current} showListing={false} />
	{/if}
	{#key listingId}
		<div class="columns">
			<section class="bg-panel" aria-label="Calendar">
				<ListingCalendar {bookings} blocks={hub.blocks[listingId] ?? []} />
				<div class="date-tools bg-panel-flush">
					<Button
						variant="secondary"
						size="md"
						onclick={() => {
							showListingTool({ listingId, tool: 'block' });
						}}>Block dates</Button
					>
					<Button
						variant="secondary"
						size="md"
						onclick={() => {
							showListingTool({ listingId, tool: 'sync' });
						}}>Sync calendars</Button
					>
				</div>
			</section>
			<section class="bg-panel messages" aria-labelledby="listing-messages">
				<h2 id="listing-messages">Messages</h2>
				{#if conversations.length > 0}
					<div class="conversations bg-panel-flush">
						<ConversationList {conversations} flat onchange={hub.refresh} />
					</div>
				{:else}
					<PanelEmpty image="/icons/chat-bubble.webp" message="No messages yet" />
				{/if}
			</section>
		</div>
	{/key}
{/if}

<ListingToolSheet
	onblocks={(id: string, dates: BlockedDates[]) => {
		hub.showBlocks(id, dates);
	}}
	onclosed={() => void hub.refresh()}
/>

<style>
	.banner {
		position: relative;
		display: flex;
		flex: none;
		align-items: flex-end;
		height: clamp(160px, 18vw, 220px);
		overflow: hidden;
		border-radius: 22px;
		background: var(--bg-card);
	}
	.banner img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	h1 {
		position: relative;
		box-sizing: border-box;
		width: 100%;
		margin: 0;
		padding: 48px 20px 16px;
		background: linear-gradient(transparent, rgb(0 0 0 / 62%));
		color: #fff;
		font-size: clamp(22px, 3vw, 30px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.15;
	}
	.bare h1 {
		background: none;
		color: var(--bg-ink);
	}
	.links {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		padding: 4px;
		margin: -4px;
		scrollbar-width: none;
	}
	.links a {
		flex: 0 0 auto;
		padding: 9px 16px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font-size: 14px;
		text-decoration: none;
	}
	.links a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.columns {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(360px, 100%), 1fr));
		align-items: start;
		gap: 16px;
	}
	.columns :global(.calendar) {
		width: 100%;
		max-width: 520px;
		align-self: center;
		margin-inline: auto;
	}
	.columns :global(.day.free) {
		border-color: var(--bg-hairline);
		background: transparent;
	}
	.columns :global(.day.free.today) {
		border-color: var(--bg-accent);
	}
	.date-tools {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.conversations :global(.row) {
		--row-surface: var(--bg-card);
		padding-inline: 8px;
		box-shadow: none;
	}
	.conversations :global(.row:hover) {
		--row-surface: var(--bg-sunken);
	}
	h2 {
		margin: 0;
		font-size: 19px;
		font-weight: 500;
	}
</style>
