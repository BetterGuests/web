<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import CalendarSync from '#lib/components/CalendarSync.svelte';
	import ConversationList from '#lib/components/ConversationList.svelte';
	import HostBlockDates from '#lib/components/HostBlockDates.svelte';
	import HostStayRow from '#lib/components/HostStayRow.svelte';
	import ListingCalendar from '#lib/components/ListingCalendar.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import type { BlockedDates } from '#lib/stays/calendarSync.ts';
	import { hostCover } from '#lib/stays/hostCovers.svelte.ts';
	import { localDay, todayBoard } from '#lib/stays/hostDashboard.ts';
	import { getHostHub } from '#lib/stays/hostHub.ts';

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

	const links = $derived.by(() => {
		const params = { listingId };
		return [
			listing?.published
				? { label: 'View', href: resolve('/stays/[id]', { id: listingId }) }
				: { label: 'Publish', href: resolve('/hosting/listings/[listingId]/publish', params) },
			{ label: 'Photos', href: resolve('/hosting/listings/[listingId]/photos', params) },
			{ label: 'Price', href: resolve('/hosting/listings/[listingId]/price', params) },
			{ label: 'Arrival', href: resolve('/hosting/listings/[listingId]/arrival', params) },
			{ label: 'Welcome', href: resolve('/hosting/listings/[listingId]/welcome', params) },
			{
				label: 'Automatic messages',
				href: resolve('/hosting/listings/[listingId]/messages', params)
			}
		];
	});

	function showBlocks(dates: BlockedDates[]) {
		hub.showBlocks(listingId, dates);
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
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href={link.href}>{link.label}</a>
		{/each}
	</nav>

	{#if board.requests.length > 0}
		<HostStayRow title="Waiting for your answer" stays={board.requests} showListing={false} />
	{/if}
	{#key listingId}
		<div class="columns">
			<div class="column">
				<ListingCalendar {bookings} blocks={hub.blocks[listingId] ?? []} />
				<details>
					<summary>Block dates</summary>
					<HostBlockDates {listingId} onblocks={showBlocks} />
				</details>
				<details>
					<summary>Sync calendars</summary>
					<CalendarSync {listingId} onblocks={showBlocks} />
				</details>
			</div>
			<div class="column">
				<section class="group" aria-labelledby="listing-messages">
					<h2 id="listing-messages">Messages</h2>
					{#if conversations.length > 0}
						<ConversationList {conversations} flat onchange={hub.refresh} />
					{:else}
						<p class="quiet">No messages yet</p>
					{/if}
				</section>
				{#if current.length > 0}
					<HostStayRow title="Stays" stays={current} showListing={false} />
				{/if}
			</div>
		</div>
	{/key}
{/if}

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
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 32px;
	}
	.column {
		display: flex;
		flex: 1 1 360px;
		flex-direction: column;
		gap: 20px;
		min-width: 0;
	}
	.group {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	details {
		border-top: 1px solid var(--bg-hairline);
	}
	summary {
		padding: 14px 0;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
	}
	summary:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	h2 {
		margin: 0;
		font-size: 19px;
		font-weight: 500;
	}
	.quiet {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
</style>
