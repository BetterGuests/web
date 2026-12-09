<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import GuestTripCard from '#lib/components/GuestTripCard.svelte';
	import ListingGallery from '#lib/components/ListingGallery.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import ReservationSkeleton from '#lib/components/skeletons/ReservationSkeleton.svelte';
	import { photoTour } from '#lib/stays/stayPricing.ts';
	import { useTripBooking } from '#lib/trips/tripBooking.svelte.ts';
	import { swipeDismiss } from '#lib/ui/swipeDismiss.ts';

	const trip = useTripBooking(() => page.params.id ?? '');
	const booking = $derived(trip.booking);
	const listing = $derived(trip.listing);

	function goBack() {
		if (window.history.length > 1) window.history.back();
		else if (booking?.status === 'cancelled') void goto(resolve('/trips'));
		else void goto(resolve('/trips/[id]', { id: page.params.id ?? '' }));
	}
</script>

<svelte:head>
	<title>Reservation details · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet person(role: string, name: string, avatar: string | undefined)}
	<section class="part">
		<h2>{role}</h2>
		<p class="person">
			<span class="avatar">
				{#if avatar}<img src={avatar} alt="" />{:else}{name.slice(0, 1)}{/if}
			</span>
			{name}
		</p>
	</section>
{/snippet}

<div class="shell">
	<SiteBarSlot hideOnMobile back />
	<main {@attach swipeDismiss({ ondismiss: goBack, page: true })}>
		<ListingGallery
			title={booking?.listingTitle ?? 'Your place'}
			photos={listing?.photos ?? []}
			sections={listing ? photoTour(listing) : []}
			onback={goBack}
		/>
		<div class="content">
			<h1>Reservation details</h1>
			{#if trip.failure}
				<ProblemScreen error={trip.failure} onretry={trip.retry} backHref="/trips" />
			{:else if booking}
				<section class="part">
					<h2>Your place</h2>
					<p><strong>{booking.listingTitle}</strong></p>
					<p class="quiet">{booking.listingPlace}</p>
					{#if listing}
						<a href={resolve('/stays/[id]', { id: booking.listingId })}>View listing</a>
					{/if}
				</section>
				<div class="part">
					{#key booking.id}
						<GuestTripCard
							{booking}
							flat
							onrefresh={trip.refreshQuietly}
							onchange={trip.show}
							onrebook={trip.bookAgain}
						/>
					{/key}
				</div>
				{@render person('Who’s coming', booking.guestName, booking.guestAvatarUrl)}
				{@render person('Hosted by', booking.hostName, booking.hostAvatarUrl)}
				<section class="part">
					<h2>Support</h2>
					<a href={resolve('/help')}>Help center</a>
				</section>
			{:else}
				<ReservationSkeleton photo={false} />
			{/if}
		</div>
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
	.shell {
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 100dvh;
		overflow-x: clip;
	}
	main {
		display: flex;
		flex-direction: column;
		gap: 16px;
		box-sizing: border-box;
		width: 100%;
		max-width: calc(640px + 2 * var(--bg-page-x));
		margin-inline: auto;
		padding: 24px var(--bg-page-x) 96px;
	}
	.content {
		display: flex;
		flex-direction: column;
	}
	h1 {
		margin: 0 0 24px;
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
	.part {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		padding: 24px 0;
		border-top: 1px solid var(--bg-hairline);
	}
	.part h2 {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: 18px;
		font-weight: 600;
	}
	.part p {
		margin: 0;
	}
	.part a {
		color: var(--bg-ink);
		font-weight: 600;
	}
	.part > :global(.timeline),
	.part > :global(.trip) {
		align-self: stretch;
	}
	.part > :global(.timeline) {
		margin-bottom: 16px;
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
	@media (max-width: 720px) {
		main {
			padding-top: 0;
		}
		.content {
			order: 2;
			position: relative;
			z-index: 1;
			margin: -48px calc(-1 * var(--bg-page-x)) 0;
			padding: 32px var(--bg-page-x) 0;
			border-radius: var(--bg-radius-sheet) var(--bg-radius-sheet) 0 0;
			background: var(--bg-ground);
		}
		h1 {
			text-align: center;
		}
	}
</style>
