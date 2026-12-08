<script lang="ts">
	import { page } from '$app/state';
	import CheckoutJourney from '#lib/components/CheckoutJourney.svelte';
	import HostRequest from '#lib/components/HostRequest.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import ReviewSteps from '#lib/components/ReviewSteps.svelte';
	import TripCard from '#lib/components/TripCard.svelte';
	import TripTimeline from '#lib/components/TripTimeline.svelte';
	import type { BookingDetail, BookingStatus } from '#lib/api/bookings.ts';
	import { tripCard } from '#lib/trips/tripCard.ts';
	import type { BookingReviews, CheckoutActions, StayPhase, TripStay } from '#lib/trips/types.ts';

	interface PreviewTrip {
		readonly status: BookingStatus;
		readonly role: 'guest' | 'host';
		readonly phase?: StayPhase;
		readonly opensInHours?: number;
	}

	const HOUR_MS = 60 * 60 * 1000;
	const FAKE_UPLOAD_MS = 700;
	const TRIPS = {
		requested: { status: 'requested', role: 'guest' },
		declined: { status: 'declined', role: 'guest' },
		booked: { status: 'confirmed', role: 'guest', phase: 'upcoming' },
		'check-in': {
			status: 'confirmed',
			role: 'guest',
			phase: 'check_in_open'
		},
		'trip-locked': {
			status: 'confirmed',
			role: 'guest',
			phase: 'checked_in',
			opensInHours: 2.25
		},
		'trip-open': {
			status: 'confirmed',
			role: 'guest',
			phase: 'checked_in',
			opensInHours: -1
		},
		'trip-review': {
			status: 'completed',
			role: 'guest',
			phase: 'completed'
		},
		'host-request': { status: 'requested', role: 'host' },
		'host-staying': {
			status: 'confirmed',
			role: 'host',
			phase: 'checked_in'
		},
		'host-trip': { status: 'completed', role: 'host', phase: 'completed' }
	} as const satisfies Record<string, PreviewTrip>;

	const SCENES = [...Object.keys(TRIPS), 'journey', 'journey-locked', 'host-review'];

	const scene = $derived(page.url.searchParams.get('scene') ?? 'requested');
	const now = new Date();

	function fakeStay(
		phase: StayPhase,
		opensInHours: number,
		role: 'guest' | 'host' = 'guest'
	): TripStay {
		const checkOut = new Date(now.getTime() + (opensInHours + 3) * HOUR_MS);
		return {
			bookingId: 'preview',
			listingId: 'preview-listing',
			listingTitle: 'Juniper Cabin',
			role,
			phase,
			startsOn: '2026-11-23',
			endsOn: '2026-11-26',
			checkInAt: new Date(now.getTime() - 3 * 24 * HOUR_MS).toISOString(),
			checkOutAt: checkOut.toISOString(),
			arrivalOpensAt: new Date(now.getTime() - 5 * 24 * HOUR_MS).toISOString(),
			checkOutOpensAt: new Date(checkOut.getTime() - 3 * HOUR_MS).toISOString(),
			timeZone: 'America/Denver',
			checkedInAt: new Date(now.getTime() - 3 * 24 * HOUR_MS).toISOString(),
			canCheckIn: false,
			canCheckOut: opensInHours <= 0,
			arrival: {
				entryInstructions: 'Side gate, then the blue door.',
				entryCode: '4821',
				wifiName: 'Juniper',
				wifiPassword: 'pinecone',
				checkoutInstructions:
					'- Start the dishwasher\n- Used towels in the tub\n- Turn the heat down to 62\n- Keys on the hook by the door'
			}
		};
	}

	function fakeBooking(trip: PreviewTrip): BookingDetail {
		return {
			id: 'preview',
			listingId: 'preview-listing',
			status: trip.status,
			role: trip.role,
			startsOn: '2026-11-23',
			endsOn: '2026-11-26',
			nights: 3,
			nightlyPriceCents: 21_400,
			stayCents: 64_200,
			totalCents: 64_200,
			currency: 'USD',
			listingTitle: 'Juniper Cabin',
			listingPlace: 'Estes Park, Colorado',
			hostName: 'Dana',
			guestName: 'Sam',
			guestVerified: trip.status !== 'requested',
			verificationLevel: '',
			createdAt: now.toISOString()
		};
	}

	function isTripScene(name: string): name is keyof typeof TRIPS {
		return Object.hasOwn(TRIPS, name);
	}

	function previewCard(name: string) {
		if (!isTripScene(name)) return null;
		const trip: PreviewTrip = TRIPS[name];
		const booking = fakeBooking(trip);
		const base = trip.phase ? fakeStay(trip.phase, trip.opensInHours ?? -5, trip.role) : null;
		const stay = base && {
			...base,
			canCheckIn: trip.role === 'guest' && trip.phase === 'check_in_open',
			arrival: trip.phase === 'upcoming' ? undefined : base.arrival
		};
		const reviews: BookingReviews | null =
			trip.phase === 'completed'
				? {
						...guestReviews,
						role: trip.role,
						subjectName: trip.role === 'guest' ? 'Dana' : 'Sam'
					}
				: null;
		return { booking, stay, model: tripCard({ booking, stay, reviews, now }) };
	}

	const guestReviews: BookingReviews = {
		listingTitle: 'Juniper Cabin',
		role: 'guest',
		subjectName: 'Dana',
		canReview: true,
		windowClosesAt: new Date(now.getTime() + 14 * 24 * HOUR_MS).toISOString()
	};

	const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

	const actions: CheckoutActions = {
		checkOut: async () => {
			await wait(FAKE_UPLOAD_MS);
			return { ...fakeStay('checked_out', 0), checkedOutAt: new Date().toISOString() };
		},
		loadReviews: () => Promise.resolve(guestReviews),
		sendReview: () => wait(FAKE_UPLOAD_MS)
	};
</script>

<nav class="scenes" aria-label="Preview scenes">
	{#each SCENES as name (name)}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href="?scene={name}" data-sveltekit-reload class:on={scene === name}>{name}</a>
	{/each}
</nav>

{#if scene === 'journey' || scene === 'journey-locked'}
	<CheckoutJourney
		stay={fakeStay('checked_in', scene === 'journey' ? -1 : 2.25)}
		{actions}
		tripHref="/stay-preview?scene=trip-open"
	/>
{:else if scene === 'host-review'}
	<PageShell title="Your review" narrow>
		<ReviewSteps
			role="host"
			subjectName="Sam"
			placeName="Juniper Cabin"
			onsend={() => wait(FAKE_UPLOAD_MS)}
		/>
	</PageShell>
{:else}
	{@const card = previewCard(scene)}
	<PageShell title="Your trip" heading="Juniper Cabin" column="card">
		{#if card && scene === 'host-request'}
			<HostRequest
				booking={card.booking}
				model={card.model}
				stay={card.stay}
				onapprove={() => undefined}
				ondeny={() => undefined}
				onmessage={() => undefined}
			/>
		{:else if card}
			{#if card.stay?.role === 'guest'}<TripTimeline stay={card.stay} />{/if}
			<TripCard
				booking={card.booking}
				model={card.model}
				stay={card.stay}
				onmessage={() => undefined}
				onwithdraw={() => undefined}
			/>
		{/if}
	</PageShell>
{/if}

<style>
	.scenes {
		position: fixed;
		top: 50%;
		right: 0;
		opacity: 0.5;
		z-index: 10;
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		max-width: 90px;
		padding: 6px;
		border-radius: 12px;
		background: rgba(21, 18, 15, 0.8);
		font-size: 11px;
	}
	.scenes a {
		padding: 2px 6px;
		border-radius: 6px;
		color: #fff;
	}
	.scenes a.on {
		background: #fff;
		color: #000;
	}
</style>
