<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { page } from '$app/state';
	import type { BookingDetail } from '#lib/api/bookings.ts';
	import { getCalendarSync } from '#lib/api/calendars.ts';
	import { listHostBookings, listHostListings } from '#lib/api/hosting.ts';
	import { listConversations, type Conversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import DashboardTabs from '#lib/components/DashboardTabs.svelte';
	import HostRail from '#lib/components/HostRail.svelte';
	import HubSkeleton from '#lib/components/HubSkeleton.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import { HOST_TABS } from '#lib/content/dashboardTabs.ts';
	import type { BlockedDates } from '#lib/stays/calendarSync.ts';
	import { setHostHub } from '#lib/stays/hostHub.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';
	import { pmsImports } from '#lib/stays/pmsImports.svelte.ts';

	type Phase = 'loading' | 'ready' | 'error';

	const BOARD_FRAMES = new Set(['booking', 'ready']);
	const INBOX_FRAMES = new Set(['message', 'message_deleted', 'booking', 'ready']);

	let { children }: { children: Snippet } = $props();

	let phase = $state<Phase>('loading');
	let bookings = $state<BookingDetail[]>([]);
	let listings = $state<HostListing[]>([]);
	let conversations = $state<Conversation[]>([]);
	let blocks = $state<Record<string, BlockedDates[]>>({});
	let failure = $state<unknown>(null);

	const wide = $derived(
		page.route.id === '/hosting/payouts' || page.route.id === '/hosting/reviews'
	);
	const railed = $derived(!wide);
	const skeletonView = $derived.by(() => {
		if (wide) return 'payouts';
		if (page.params.bookingId) return 'reservation';
		return page.params.listingId ? 'listing' : 'overview';
	});
	const stayListingId = $derived(
		bookings.find((booking) => booking.id === page.params.bookingId)?.listingId
	);

	async function loadBlocks(places: readonly HostListing[]) {
		await Promise.all(
			places.map(async (place) => {
				try {
					blocks[place.id] = (await getCalendarSync(place.id)).blocks;
				} catch {
					return;
				}
			})
		);
	}

	async function fetchBoard() {
		const [places, stays] = await Promise.all([listHostListings(), listHostBookings()]);
		listings = places;
		bookings = stays;
		void loadBlocks(places);
	}

	async function refreshInbox() {
		try {
			conversations = await listConversations();
		} catch {
			return;
		}
	}

	async function load() {
		phase = 'loading';
		try {
			await fetchBoard();
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	async function refresh() {
		try {
			await fetchBoard();
		} catch {
			return;
		}
	}

	setHostHub({
		get listings() {
			return listings;
		},
		get bookings() {
			return bookings;
		},
		get conversations() {
			return conversations;
		},
		get blocks() {
			return blocks;
		},
		refresh: async () => {
			await Promise.all([refresh(), refreshInbox()]);
		},
		forget: (ids) => {
			listings = listings.filter((listing) => !ids.includes(listing.id));
		},
		showBlocks: (listingId, dates) => {
			blocks[listingId] = dates;
		}
	});

	onMount(() => {
		void load();
		void refreshInbox();
		return subscribeRealtime((frame) => {
			if (BOARD_FRAMES.has(frame.type)) void refresh();
			if (INBOX_FRAMES.has(frame.type)) void refreshInbox();
		});
	});

	let seenImports = pmsImports.count;

	$effect(() => {
		if (pmsImports.count > seenImports) {
			seenImports = pmsImports.count;
			void refresh();
		}
	});
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="shell">
	{#snippet hostTabs()}
		<DashboardTabs tabs={HOST_TABS} label="Hosting" fallback={HOST_TABS[0]?.href} />
	{/snippet}
	<SiteBar back condense center={hostTabs} />
	{#if phase === 'loading'}
		<HubSkeleton view={skeletonView} />
	{:else if phase === 'error'}
		<div class="waiting"><ProblemScreen error={failure} onretry={load} /></div>
	{:else}
		<div class="hub" class:railed>
			{#if railed}
				<div class="side">
					<HostRail {listings} {conversations} {stayListingId} />
				</div>
			{/if}
			<main class="detail">
				{@render children()}
			</main>
		</div>
	{/if}
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.shell {
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 100dvh;
		overflow-x: clip;
	}
	.waiting {
		display: flex;
		flex: 1;
		flex-direction: column;
		padding: 24px var(--bg-page-x) 64px;
	}
	.hub {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		flex: 1;
		align-items: start;
		gap: 28px;
		padding: 20px var(--bg-page-x) 64px;
	}
	.hub.railed {
		grid-template-columns: 184px minmax(0, 1fr);
	}
	.side {
		position: sticky;
		top: 88px;
		max-height: calc(100dvh - 104px);
		overflow-y: auto;
		scrollbar-width: none;
	}
	.detail {
		display: flex;
		flex-direction: column;
		gap: 24px;
		min-width: 0;
	}
	@media (max-width: 900px) {
		.hub,
		.hub.railed {
			grid-template-columns: minmax(0, 1fr);
			gap: 20px;
			padding-top: 12px;
			padding-bottom: calc(92px + env(safe-area-inset-bottom));
		}
		.side {
			position: static;
			max-height: none;
		}
	}
</style>
