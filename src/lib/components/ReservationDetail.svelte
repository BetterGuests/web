<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import ReviewSummary from '#lib/components/ReviewSummary.svelte';
	import type { ReservationData } from '#lib/api/reservationScreen.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { BookingDetail } from '#lib/api/bookings.ts';
	import { Avatar } from '#lib/brand/index.ts';
	import GuestRating from '#lib/components/GuestRating.svelte';
	import HostTripCard from '#lib/components/HostTripCard.svelte';
	import HubPage from '#lib/components/HubPage.svelte';
	import ReservationSkeleton from '#lib/components/ReservationSkeleton.svelte';

	interface Props {
		data: ReservationData;
		onreload: () => Promise<unknown>;
		sheet?: boolean;
		ontitle?: (title: string) => void;
	}

	let { data, onreload, sheet = false, ontitle }: Props = $props();

	let loaded = $state.raw<Awaited<ReservationData['screen']> | null>(null);
	const view = $derived(loaded?.bookingId === data.bookingId ? loaded : null);

	$effect(() => {
		const pending = data.screen;
		void pending.then((screen) => {
			if (pending !== data.screen) return;
			if (screen.booking?.role === 'guest') {
				void goto(resolve('/trips/[id]', { id: screen.bookingId }), { replace: true });
				return;
			}
			loaded = screen;
		});
	});

	let changed = $state.raw<BookingDetail | null>(null);
	const booking = $derived(changed?.id === data.bookingId ? changed : (view?.booking ?? null));

	function showBooking(updated: BookingDetail) {
		changed = updated;
		void onreload();
	}

	function refreshBooking() {
		changed = null;
		void onreload();
	}
	const title = $derived.by(() => {
		if (!view || !booking) return 'Reservation';
		return booking.status === 'requested' ? 'Booking request' : booking.guestName;
	});

	$effect(() => {
		ontitle?.(title);
	});
</script>

{#snippet guestProfileLink(shown: BookingDetail)}
	{#if shown.guestId}
		<a class="profile-link" href={resolve('/users/[id]', { id: shown.guestId })}>
			<Avatar name={shown.guestName} src={shown.guestAvatarUrl} />
			<span>View profile</span>
		</a>
	{/if}
{/snippet}

{#if !view}
	<HubPage {title} bare={sheet}>
		<ReservationSkeleton />
	</HubPage>
{:else if !booking}
	<HubPage {title} bare={sheet}>
		<ProblemScreen
			error={view.error}
			onretry={onreload}
			backHref={sheet ? undefined : '/hosting'}
		/>
	</HubPage>
{:else if booking.status === 'requested'}
	<HubPage {title} bare={sheet}>
		<div class="request">
			<HostTripCard {booking} onrefresh={refreshBooking} onchange={showBooking} />
			{@render guestProfileLink(booking)}
		</div>
	</HubPage>
{:else}
	<HubPage {title} bare={sheet}>
		<div class="frame">
			<div class="reservation">
				<div class="card-column">
					<HostTripCard {booking} onrefresh={refreshBooking} onchange={showBooking} />
				</div>

				<div class="content">
					<div class="guest">
						{@render guestProfileLink(booking)}
						<p class="meta">
							{booking.listingTitle}{booking.listingPlace ? ` · ${booking.listingPlace}` : ''}
						</p>
						{#if booking.guestVerified}<p class="verified">
								ID reviewed
							</p>{:else if booking.verificationLevel === 'basic'}<p class="verified">
								Phone verified
							</p>{/if}
						{#key booking.id}
							<GuestRating bookingId={booking.id} guestName={booking.guestName} />
							<ReviewSummary source="guest" id={booking.id} />
						{/key}
					</div>
				</div>
			</div>
		</div>
	</HubPage>
{/if}

<style>
	.frame {
		container-type: inline-size;
		width: 100%;
		max-width: var(--bg-detail-max);
	}
	.request {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 20px;
		max-width: 600px;
	}
	.reservation {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(300px, var(--bg-trip-card-width));
		align-items: start;
		gap: clamp(24px, 4cqi, 64px);
		width: 100%;
	}
	.content {
		display: flex;
		grid-column: 1;
		grid-row: 1;
		flex-direction: column;
		gap: 32px;
		width: 100%;
		max-width: 640px;
		min-width: 0;
	}
	.card-column {
		grid-column: 2;
		grid-row: 1;
		min-width: 0;
	}
	.guest {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
	}
	p {
		margin: 0;
	}
	.meta {
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
	}
	.profile-link {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		color: inherit;
		font-weight: 500;
		text-underline-offset: 3px;
		text-decoration: none;
	}
	.profile-link:hover span {
		text-decoration: underline;
	}
	.profile-link:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	.verified {
		color: var(--bg-verified-ink);
		font-size: 14px;
		font-weight: 500;
	}
	@container (max-width: 720px) {
		.reservation {
			grid-template-columns: minmax(0, 1fr);
		}
		.card-column {
			grid-column: 1;
		}
		.content {
			grid-row: 2;
		}
	}
</style>
