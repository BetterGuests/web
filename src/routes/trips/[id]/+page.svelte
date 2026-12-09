<script lang="ts">
	import { tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import BottomSheet from '#lib/components/BottomSheet.svelte';
	import CityStamp from '#lib/components/CityStamp.svelte';
	import GuestTripCard from '#lib/components/GuestTripCard.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import TripStayCard from '#lib/components/TripStayCard.svelte';
	import TripStayMap from '#lib/components/TripStayMap.svelte';
	import { formatMiles } from '#lib/stays/geo.ts';
	import { appleMapsUrl, googleMapsUrl } from '#lib/stays/mapLinks.ts';
	import { searchNearby } from '#lib/stays/nearby.ts';
	import type { NearbyPlace } from '#lib/stays/types.ts';
	import { NEARBY_SHORTCUTS } from '#lib/trips/nearbyShortcuts.ts';
	import { useTripBooking } from '#lib/trips/tripBooking.svelte.ts';
	import type { SheetStage } from '#lib/ui/bottomSheet.ts';
	import TripStaySkeleton from '#lib/components/skeletons/TripStaySkeleton.svelte';

	const PANEL_WIDTH = 440;
	const PHONE_DOCK = 92;
	const PEEK_HEIGHT = 84;
	const SHEET_TOP = 76;
	const CHIPS_HEIGHT = 64;

	const narrow = new MediaQuery('max-width: 960px', false);
	const phone = new MediaQuery('max-width: 720px', false);
	const trip = useTripBooking(() => page.params.id ?? '');
	const booking = $derived(trip.booking);
	const listing = $derived(trip.listing);
	const city = $derived(
		booking?.listingPlace ? booking.listingPlace.split(',', 1).join('') : 'Your trip'
	);
	const home = $derived(listing ? { lat: listing.lat, lon: listing.lon } : null);

	let mode = $state<'trip' | 'search' | 'results'>('trip');
	let stage = $state<SheetStage>('half');
	let text = $state('');
	let query = $state('');
	let places = $state.raw<NearbyPlace[]>([]);
	let status = $state<'loading' | 'done' | 'error'>('done');
	let picked = $state.raw<NearbyPlace | null>(null);
	let field = $state<HTMLInputElement>();
	let searches: AbortController | undefined;

	const dock = $derived(phone.current ? PHONE_DOCK : 0);
	const coveredBelow = $derived(
		(narrow.current ? dock + PEEK_HEIGHT : 0) + (mode === 'results' ? CHIPS_HEIGHT : 0)
	);
	const sheetTitle = $derived(
		mode === 'trip' ? city : mode === 'search' ? 'Search the map' : query
	);

	async function openSearch() {
		mode = 'search';
		stage = 'full';
		picked = null;
		await tick();
		if (!narrow.current) field?.focus();
	}

	function closeSearch() {
		searches?.abort();
		mode = 'trip';
		stage = 'half';
		text = '';
		query = '';
		places = [];
		picked = null;
	}

	async function search(term: string) {
		const wanted = term.trim();
		if (!wanted || !booking || !home) return;
		searches?.abort();
		const controller = new AbortController();
		searches = controller;
		query = wanted;
		text = wanted;
		mode = 'results';
		stage = 'peek';
		picked = null;
		places = [];
		status = 'loading';
		field?.blur();
		try {
			const found = await searchNearby(wanted, home, booking.listingId, controller.signal);
			if (controller.signal.aborted) return;
			places = found;
			status = 'done';
		} catch (error) {
			if (controller.signal.aborted) return;
			console.warn('Could not search near this stay', error);
			status = 'error';
		}
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		void search(text);
	}

	function escape(event: KeyboardEvent) {
		if (event.key === 'Escape' && mode !== 'trip') closeSearch();
	}

	$effect(() => {
		if (page.params.id) closeSearch();
	});

	$effect(() => {
		if (narrow.current && booking?.status === 'cancelled') {
			void goto(resolve('/trips/[id]/reservation', { id: booking.id }), { replace: true });
		}
	});
</script>

<svelte:head>
	<title>{city} · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<svelte:window onkeydown={escape} />

{#snippet searchField()}
	<form class="search" role="search" onsubmit={submit}>
		<Icon name="search" size={18} />
		<input
			bind:this={field}
			bind:value={text}
			type="search"
			enterkeyhint="search"
			aria-label="Search the map"
			placeholder="Search the map"
			autocomplete="off"
		/>
		<button type="button" class="round" aria-label="Close search" onclick={closeSearch}>
			<Icon name="close" size={18} />
		</button>
	</form>
{/snippet}

{#snippet chips()}
	<ul class="chips" aria-label="Search nearby">
		{#each NEARBY_SHORTCUTS as shortcut (shortcut.label)}
			<li>
				<button
					type="button"
					class="chip"
					aria-pressed={query === shortcut.label}
					onclick={() => void search(shortcut.label)}
				>
					<Icon name={shortcut.icon} size={16} />
					{shortcut.label}
				</button>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet back(floating: boolean)}
	{#if mode === 'trip'}
		<a class={['round', { back: floating }]} href={resolve('/trips')} aria-label="Back to trips">
			<Icon name="back" size={20} />
		</a>
	{:else}
		<button
			type="button"
			class={['round', { back: floating }]}
			aria-label="Back to your trip"
			onclick={closeSearch}
		>
			<Icon name="back" size={20} />
		</button>
	{/if}
{/snippet}

{#snippet addButton()}
	<button type="button" class="add" aria-label="Search the map" onclick={openSearch}>
		<Icon name="plus" size={24} />
	</button>
{/snippet}

{#snippet body()}
	{#if trip.failure}
		<ProblemScreen error={trip.failure} onretry={trip.retry} backHref="/trips" />
	{:else if !booking}
		<TripStaySkeleton />
	{:else if mode === 'search'}
		<div class="stack">
			{@render searchField()}
			<h2>Search nearby</h2>
			<ul class="rows">
				{#each NEARBY_SHORTCUTS as shortcut (shortcut.label)}
					<li>
						<button type="button" class="row" onclick={() => void search(shortcut.label)}>
							<span class="badge"><Icon name={shortcut.icon} size={22} /></span>
							{shortcut.label}
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{:else if mode === 'results'}
		<div class="stack">
			{@render searchField()}
			{#if status === 'loading'}
				<div class="stack" aria-busy="true" aria-label="Searching">
					<Skeleton height="56px" radius="var(--bg-radius-chip)" />
					<Skeleton height="56px" radius="var(--bg-radius-chip)" />
				</div>
			{:else if status === 'error'}
				<p class="quiet" role="alert">We could not search right now.</p>
				<Button size="md" variant="secondary" onclick={() => void search(query)}>Try again</Button>
			{:else if places.length === 0}
				<p class="quiet" role="status">Nothing found near your stay.</p>
			{:else}
				<ul class="rows">
					{#each places as place (place.id)}
						<li>
							<button
								type="button"
								class="row"
								aria-pressed={picked?.id === place.id}
								onclick={() => {
									picked = place;
									stage = 'peek';
								}}
							>
								<span class="place">
									<strong>{place.name}</strong>
									<span>{formatMiles(place.distanceKm)}</span>
								</span>
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{:else}
		<div class="stack">
			<TripStayCard {booking} {listing} />
			{#key booking.id}
				<GuestTripCard
					{booking}
					compact
					onrefresh={trip.refreshQuietly}
					onchange={trip.show}
					onrebook={trip.bookAgain}
				/>
			{/key}
			<a class="row details" href={resolve('/trips/[id]/reservation', { id: booking.id })}>
				<span>Reservation details</span>
				<Icon name="chevron" size={18} />
			</a>
			<CityStamp {city} year={booking.startsOn.slice(0, 4)} />
			{#if narrow.current && home}{@render addButton()}{/if}
		</div>
	{/if}
{/snippet}

<div class="trip-view">
	{#if !narrow.current}<SiteBarSlot />{/if}
	<main>
		<div class="map">
			{#if home}
				{#key booking?.listingId}
					<TripStayMap
						{home}
						{places}
						selected={picked?.id ?? ''}
						insetLeft={narrow.current ? 0 : PANEL_WIDTH}
						insetBottom={coveredBelow}
						onpick={(place: NearbyPlace) => {
							picked = place;
						}}
					/>
				{/key}
			{/if}
		</div>

		{#if narrow.current}
			{@render back(true)}
			<BottomSheet
				bind:stage
				label="Trip"
				title={sheetTitle}
				fullTop={SHEET_TOP}
				bottomInset={dock}
				peekHeight={PEEK_HEIGHT}
			>
				{@render body()}
			</BottomSheet>
		{:else}
			<section class="panel" aria-label="Trip">
				<header>
					{@render back(false)}
					<h1>{sheetTitle}</h1>
				</header>
				<div class="scroll">{@render body()}</div>
			</section>
		{/if}

		{#if booking && home}
			{#if mode === 'trip'}
				{#if !narrow.current}{@render addButton()}{/if}
			{:else if mode === 'results'}
				<button type="button" class="pill" onclick={openSearch}>
					<Icon name="search" size={16} />
					Search the map
				</button>
				<div class="below" style:--dock="{dock}px">
					{#if picked}
						<div class="picked bg-squircle">
							<span class="place">
								<strong>{picked.name}</strong>
								<span>{formatMiles(picked.distanceKm)}</span>
							</span>
							<a href={appleMapsUrl(home, picked)} target="_blank" rel="external noopener">Apple</a>
							<a href={googleMapsUrl(home, picked)} target="_blank" rel="external noopener">
								Google
							</a>
						</div>
					{/if}
					{@render chips()}
				</div>
			{/if}
		{/if}
	</main>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.trip-view {
		display: flex;
		flex-direction: column;
		height: 100dvh;
		overflow: hidden;
	}
	main {
		position: relative;
		flex: 1 1 auto;
		min-height: 0;
	}
	.map {
		position: absolute;
		inset: 0;
		background: var(--bg-sunken);
	}
	.panel {
		position: absolute;
		top: 16px;
		bottom: 16px;
		left: 16px;
		display: flex;
		width: 408px;
		flex-direction: column;
		overflow: hidden;
		border-radius: var(--bg-radius-card);
		background: var(--bg-ground);
		box-shadow: var(--bg-shadow-floating);
	}
	.panel header {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 16px 16px 12px;
	}
	h1,
	h2 {
		margin: 0;
		font-family: var(--bg-sans);
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	h1 {
		font-size: 24px;
	}
	h2 {
		font-size: 18px;
	}
	.scroll {
		flex: 1 1 auto;
		min-height: 0;
		padding: 4px 16px 88px;
		overflow-y: auto;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.round {
		display: inline-flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: var(--bg-shadow-raised);
		cursor: pointer;
	}
	.back {
		position: absolute;
		top: max(16px, env(safe-area-inset-top));
		left: 16px;
		z-index: 20;
	}
	.search {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 4px 4px 4px 16px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
	}
	.search input {
		flex: 1 1 auto;
		min-width: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 16px;
		outline: none;
	}
	.search input::-webkit-search-cancel-button {
		display: none;
	}
	.search:focus-within {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.rows,
	.chips {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 16px;
		width: 100%;
		min-height: 56px;
		padding: 8px 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 16px;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
	}
	.details {
		box-sizing: border-box;
		justify-content: space-between;
		padding: 16px var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		font-weight: 600;
		box-shadow: var(--bg-shadow-raised);
	}
	.badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: var(--bg-radius-chip);
		background: var(--bg-sunken);
	}
	.place {
		display: flex;
		min-width: 0;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 2px;
	}
	.place span {
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.quiet {
		margin: 0;
		color: var(--bg-ink-2);
	}
	.add {
		display: inline-flex;
		flex: 0 0 auto;
		align-self: center;
		align-items: center;
		justify-content: center;
		width: 56px;
		height: 56px;
		border: 0;
		border-radius: 50%;
		background: var(--bg-ink);
		color: var(--bg-ground);
		box-shadow: var(--bg-shadow-floating);
		cursor: pointer;
	}
	.pill {
		position: absolute;
		top: max(16px, env(safe-area-inset-top));
		left: 50%;
		z-index: 20;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 20px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		font-weight: 600;
		white-space: nowrap;
		box-shadow: var(--bg-shadow-floating);
		cursor: pointer;
		translate: -50% 0;
	}
	.below {
		position: fixed;
		right: 0;
		bottom: calc(var(--dock) + 96px);
		left: 0;
		z-index: 29;
		display: flex;
		flex-direction: column;
		gap: 8px;
		pointer-events: none;
	}
	.below > * {
		pointer-events: auto;
	}
	.chips {
		display: flex;
		gap: 8px;
		padding: 4px 16px 8px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		white-space: nowrap;
		box-shadow: var(--bg-shadow-raised);
		cursor: pointer;
	}
	.chip[aria-pressed='true'] {
		background: var(--bg-ink);
		color: var(--bg-ground);
	}
	.picked {
		display: flex;
		align-items: center;
		gap: 16px;
		margin: 0 16px;
		padding: 12px 16px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
	}
	.picked a {
		color: var(--bg-ink);
		font-weight: 600;
	}
	.round:focus-visible,
	.row:focus-visible,
	.chip:focus-visible,
	.pill:focus-visible,
	.add:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (min-width: 961px) {
		.pill {
			left: calc(50% + 212px);
		}
		.below {
			position: absolute;
			bottom: 24px;
			left: 440px;
		}
		.add {
			position: absolute;
			bottom: 32px;
			left: 352px;
			z-index: 31;
		}
	}
</style>
