<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Skeleton } from '#lib/brand/index.ts';
	import GuestTripCard from '#lib/components/GuestTripCard.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { useTripBooking } from '#lib/trips/tripBooking.svelte.ts';
	import ReservationSkeleton from '#lib/components/skeletons/ReservationSkeleton.svelte';

	const trip = useTripBooking(() => page.params.id ?? '');
	const booking = $derived(trip.booking);
	const listing = $derived(trip.listing);
	const photos = $derived(listing?.photos ?? []);
</script>

{#snippet person(role: string, name: string, avatar: string | undefined)}
	<section class="card bg-squircle">
		<h2>{role}</h2>
		<p class="person">
			<span class="avatar">
				{#if avatar}<img src={avatar} alt="" />{:else}{name.slice(0, 1)}{/if}
			</span>
			{name}
		</p>
	</section>
{/snippet}

<PageShell title="Reservation details" column="card">
	{#snippet actions()}
		<a class="back" href={resolve('/trips/[id]', { id: page.params.id ?? '' })}>
			<Icon name="back" size={16} />
			Trip
		</a>
	{/snippet}
	{#if trip.failure}
		<ProblemScreen error={trip.failure} onretry={trip.retry} backHref="/trips" />
	{:else if booking}
		{#if photos.length}
			<ul class="photos" aria-label="Photos of your place">
				{#each photos as photo, index (photo)}
					<li>
						<img
							src={photo}
							alt={listing?.photoAlts?.[index] ?? ''}
							loading={index === 0 ? 'eager' : 'lazy'}
						/>
					</li>
				{/each}
			</ul>
		{:else if listing === undefined}
			<span class="photo-wait">
				<Skeleton height="100%" radius="var(--bg-radius-card)" />
			</span>
		{/if}
		<section class="card bg-squircle">
			<h2>Your place</h2>
			<p><strong>{booking.listingTitle}</strong></p>
			<p class="quiet">{booking.listingPlace}</p>
			{#if listing}
				<a href={resolve('/stays/[id]', { id: booking.listingId })}>View listing</a>
			{/if}
		</section>
		{#key booking.id}
			<GuestTripCard
				{booking}
				onrefresh={trip.refreshQuietly}
				onchange={trip.show}
				onrebook={trip.bookAgain}
			/>
		{/key}
		{@render person('Who’s coming', booking.guestName, booking.guestAvatarUrl)}
		{@render person('Hosted by', booking.hostName, booking.hostAvatarUrl)}
		<section class="card bg-squircle">
			<h2>Support</h2>
			<a href={resolve('/help')}>Help center</a>
		</section>
	{:else}
		<ReservationSkeleton />
	{/if}
</PageShell>

<style>
	.back {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 44px;
		color: var(--bg-ink);
		font-weight: 600;
		text-decoration: none;
	}
	.photo-wait {
		display: block;
		width: 88%;
		aspect-ratio: 3 / 2;
	}
	.photos {
		display: flex;
		gap: 8px;
		margin: 0;
		padding: 0;
		overflow-x: auto;
		list-style: none;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
	}
	.photos li {
		flex: 0 0 88%;
		scroll-snap-align: start;
	}
	.photos li:only-child {
		flex-basis: 100%;
	}
	.photos img {
		display: block;
		width: 100%;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		border-radius: var(--bg-radius-card);
	}
	.card {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
	}
	.card h2 {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: 18px;
		font-weight: 600;
	}
	.card p {
		margin: 0;
	}
	.card a {
		color: var(--bg-ink);
		font-weight: 600;
	}
	.quiet {
		color: var(--bg-ink-2);
	}
	.person {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.avatar {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		overflow: hidden;
		border-radius: 50%;
		background: var(--bg-sunken);
		font-weight: 600;
	}
	.avatar img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
