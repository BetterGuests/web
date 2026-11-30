<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import type { BookingDetail } from '#lib/api/bookings.ts';
	import { listHostBookings, listHostListings } from '#lib/api/hosting.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import CalendarSync from '#lib/components/CalendarSync.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import HostBlockDates from '#lib/components/HostBlockDates.svelte';
	import HostPlaceCard from '#lib/components/HostPlaceCard.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import {
		leadingBlanks,
		localDay,
		monthDays,
		monthTitle,
		shiftMonth,
		type Month
	} from '#lib/stays/hostDashboard.ts';
	import type { BlockedDates } from '#lib/stays/calendarSync.ts';
	import type { HostListing } from '#lib/stays/hostListings.ts';

	type Phase = 'loading' | 'ready' | 'error';

	const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
	const STATE_LABELS = { free: 'open', held: 'on hold', booked: 'booked', blocked: 'blocked' };

	const now = new Date();
	const today = localDay(now);

	let phase = $state<Phase>('loading');
	let listings = $state<HostListing[]>([]);
	let bookings = $state<BookingDetail[]>([]);
	let chosen = $state('');
	let month = $state<Month>({ year: now.getFullYear(), index: now.getMonth() });

	let blocked = $state<{ listingId: string; dates: BlockedDates[] }>({ listingId: '', dates: [] });

	const days = $derived(
		monthDays(
			month,
			bookings.filter((booking) => booking.listingId === chosen),
			blocked.listingId === chosen ? blocked.dates : []
		)
	);

	const chosenListing = $derived(listings.find((listing) => listing.id === chosen));

	let failure = $state<unknown>(null);

	async function load() {
		phase = 'loading';
		try {
			const [places, stays] = await Promise.all([listHostListings(), listHostBookings()]);
			listings = places;
			bookings = stays;
			const asked = page.url.searchParams.get('listing');
			chosen =
				places.find((place) => place.id === asked)?.id ??
				places.find((place) => place.published)?.id ??
				places[0]?.id ??
				'';
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Calendar">
	{#if phase === 'loading'}
		<div class="bg-state-fill" aria-busy="true"><Skeleton height="320px" radius="22px" /></div>
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else if listings.length === 0}
		<ProfileEmpty
			image="/icons/guests.png"
			title="No places yet"
			message="List a place to see its calendar."
		/>
	{:else}
		<div class="places" role="group" aria-label="Choose a place">
			{#each listings as listing (listing.id)}
				<button
					type="button"
					class="chip"
					aria-pressed={chosen === listing.id}
					onclick={() => {
						chosen = listing.id;
					}}>{listing.title}</button
				>
			{/each}
		</div>

		<div class="layout">
			<div class="calendar">
				<div class="head">
					<button
						type="button"
						class="chip"
						onclick={() => {
							month = shiftMonth(month, -1);
						}}>Previous</button
					>
					<h2 class="month" aria-live="polite">{monthTitle(month)}</h2>
					<button
						type="button"
						class="chip"
						onclick={() => {
							month = shiftMonth(month, 1);
						}}>Next</button
					>
				</div>
				<div class="grid" aria-hidden="true">
					{#each WEEKDAYS as weekday (weekday)}
						<span class="weekday">{weekday}</span>
					{/each}
				</div>
				<ol class="grid">
					{#each days as day, index (day.date)}
						<li
							class="day {day.state}"
							class:today={day.date === today}
							style:grid-column-start={index === 0 ? leadingBlanks(month) + 1 : undefined}
							aria-label="{day.date}, {STATE_LABELS[day.state]}"
						>
							<span aria-hidden="true">{day.day}</span>
							{#if day.state !== 'free'}
								<span class="tag" aria-hidden="true">{STATE_LABELS[day.state]}</span>
							{/if}
						</li>
					{/each}
				</ol>
			</div>
			{#if chosenListing}
				<aside class="summary" aria-label="Chosen place">
					{#key chosenListing.id}
						<HostPlaceCard listing={chosenListing} />
					{/key}
				</aside>
			{/if}
		</div>

		{#key chosen}
			<div class="block-dates">
				<HostBlockDates
					listingId={chosen}
					onblocks={(dates: BlockedDates[]) => {
						blocked = { listingId: chosen, dates };
					}}
				/>
			</div>
			<CalendarSync
				listingId={chosen}
				onblocks={(dates: BlockedDates[]) => {
					blocked = { listingId: chosen, dates };
				}}
			/>
		{/key}
	{/if}
</DashboardPage>

<style>
	.places {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.chip {
		flex: 0 0 auto;
		padding: 9px 14px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		color: var(--bg-ink);
		font: inherit;
		font-size: 14px;
		cursor: pointer;
	}
	.chip[aria-pressed='true'] {
		border-color: var(--bg-ink);
		background: var(--bg-ink);
		color: var(--bg-ground);
	}
	.chip:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.layout {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 32px;
	}
	.summary {
		flex: 0 0 280px;
		min-width: 0;
	}
	.calendar {
		display: flex;
		flex-direction: column;
		gap: 10px;
		flex: 1 1 420px;
		min-width: 0;
		max-width: 720px;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.block-dates {
		max-width: 420px;
	}
	.month {
		margin: 0;
		font-size: 19px;
		font-weight: 500;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.weekday {
		color: var(--bg-ink-2);
		font-size: 12px;
		text-align: center;
	}
	.day {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		aspect-ratio: 1;
		border: 2px solid transparent;
		border-radius: 12px;
		background: var(--bg-card);
		font-size: 15px;
	}
	.day.held {
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
	}
	.day.booked {
		background: var(--bg-ink);
		color: var(--bg-ground);
	}
	.day.blocked {
		background: var(--bg-sunken);
		color: var(--bg-ink-2);
		text-decoration: line-through;
	}
	.day.today {
		border-color: var(--bg-accent);
	}
	.tag {
		font-size: 10px;
		white-space: nowrap;
	}
</style>
