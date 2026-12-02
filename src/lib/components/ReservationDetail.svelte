<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { cashbackUndelivered } from '#lib/cashback/refunds.ts';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import ReviewSummary from '#lib/components/ReviewSummary.svelte';
	import StayPayoutCard from '#lib/components/StayPayoutCard.svelte';
	import type { ReservationData } from '#lib/api/reservationScreen.ts';
	import type { ReviewDecision } from '#lib/cashback/types.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { BookingDetail } from '#lib/api/bookings.ts';
	import { Avatar, Button, TextField, VerifiedBadge } from '#lib/brand/index.ts';
	import GuestRating from '#lib/components/GuestRating.svelte';
	import HostTripCard from '#lib/components/HostTripCard.svelte';
	import HubPage from '#lib/components/HubPage.svelte';
	import ReservationSkeleton from '#lib/components/ReservationSkeleton.svelte';
	import { formatMoney, formatWhen, isReviewOpen } from '#lib/cashback/bundles.ts';
	import { reviewSubmission } from '#lib/cashback/cashback.ts';
	import { stayPhotos } from '#lib/cashback/reviewQueue.ts';
	import { describeError } from '#lib/cashback/cashbackErrors.ts';
	import { moneyBackName } from '#lib/stays/cleaningFee.ts';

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

	const trip = $derived(view?.trip ?? null);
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

	const waiting = $derived(
		(trip?.bundles ?? []).flatMap((b) =>
			b.tasks.filter((t) => t.status === 'checking').map((t) => ({ ...t, bundleLabel: b.label }))
		)
	);

	const reviewOpen = $derived(trip ? isReviewOpen(trip) : false);
	const charged = $derived((trip?.cleaningFee ?? 0) > 0);
	const backName = $derived(moneyBackName(trip?.cleaningFee ?? 0));

	let busyKey = $state<string | null>(null);
	let noteKey = $state<string | null>(null);
	let note = $state('');
	let noteError = $state('');
	let errors = $state<Record<string, string>>({});
	let result = $state<{ label: string; text: string } | null>(null);

	const NOTE_REQUIRED = 'Tell your guest why.';

	async function review(
		t: { key: string; label: string; submissionId?: string },
		decision: ReviewDecision
	) {
		if (!t.submissionId || busyKey) return;
		const text = note.trim();
		if (decision === 'reject' && !text) {
			noteError = NOTE_REQUIRED;
			return;
		}
		busyKey = t.key;
		errors = {};
		noteError = '';
		try {
			await reviewSubmission(t.submissionId, decision, text);
			result = {
				label: t.label,
				text:
					decision !== 'reject'
						? 'Accepted.'
						: charged
							? 'Rejected. You keep this share of the cleaning fee.'
							: 'Rejected. This photo will not pay cash back.'
			};
			noteKey = null;
			note = '';
		} catch (error) {
			errors[t.key] = describeError(error);
		} finally {
			busyKey = null;
		}
		await onreload();
	}

	function openNote(key: string) {
		noteKey = key;
		note = '';
		noteError = '';
	}

	let brokenPhotos = $state<Record<string, boolean>>({});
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
								<VerifiedBadge label="ID reviewed" variant="inline" />
							</p>{:else if booking.verificationLevel === 'basic'}<p class="verified">
								Phone verified
							</p>{/if}
						{#key booking.id}
							<GuestRating bookingId={booking.id} guestName={booking.guestName} />
							<ReviewSummary source="guest" id={booking.id} />
						{/key}
					</div>

					{#if trip && (waiting.length || trip.bundles.length)}
						<section class="photos" aria-labelledby="photos-title">
							<h2 id="photos-title">Chore photos</h2>
							<p class="lede">
								{#if !reviewOpen}
									Review closed {formatWhen(trip.settlesAt)}.
								{:else if waiting.length}
									Reject by {formatWhen(trip.settlesAt)}. Photos you don’t reject {charged
										? 'refund that share of the cleaning fee.'
										: 'come out of your payout.'}
								{:else if stayPhotos(trip.bundles) === 'reviewed'}
									All photos reviewed.
								{:else}
									No photos yet.
								{/if}
							</p>
							{#if result}
								<section class="notice" role="status">
									<p class="lede"><b>{result.label}.</b> {result.text}</p>
									<Button variant="ghost" size="sm" onclick={() => (result = null)}>Dismiss</Button>
								</section>
							{/if}

							{#if reviewOpen && waiting.length}
								<div class="shots">
									{#each waiting as t (t.key)}
										<section class="item" aria-label={t.label}>
											<div class="frame">
												{#if t.photoUrl && !brokenPhotos[t.photoUrl]}
													<img
														src={t.photoUrl}
														alt="Guest photo of {t.label.toLowerCase()}"
														onerror={() => t.photoUrl && (brokenPhotos[t.photoUrl] = true)}
													/>
												{:else}
													<span class="meta nophoto">Photo preview is not available.</span>
												{/if}
											</div>
											<div class="body">
												<h3>{t.label}</h3>
												<p class="meta">{t.bundleLabel} · {t.hint}</p>

												{#if !t.submissionId}
													<p class="error" role="alert">
														We cannot review this photo yet. Reload the page and try again.
													</p>
												{:else if noteKey === t.key}
													<form
														class="note"
														onsubmit={(e) => {
															e.preventDefault();
															void review(t, 'reject');
														}}
													>
														<TextField
															label="Why are you rejecting this photo?"
															bind:value={note}
															error={noteError}
															maxlength={500}
															required
														/>
														<div class="actions">
															<Button
																variant="danger"
																type="submit"
																size="md"
																loading={busyKey === t.key}>Reject photo</Button
															>
															<Button
																variant="ghost"
																size="sm"
																disabled={busyKey === t.key}
																onclick={() => (noteKey = null)}>Cancel</Button
															>
														</div>
													</form>
												{:else}
													<div class="actions">
														<Button
															size="md"
															loading={busyKey === t.key}
															disabled={!!busyKey}
															onclick={() => review(t, 'approve')}>Accept</Button
														>
														<Button
															size="md"
															variant="danger"
															disabled={!!busyKey}
															onclick={() => {
																openNote(t.key);
															}}>Reject</Button
														>
													</div>
												{/if}
												<ErrorToast message={errors[t.key]} />
											</div>
										</section>
									{/each}
								</div>
							{/if}

							<p class="row">
								<span>
									{trip.settlement !== 'settled'
										? `${backName} on track`
										: cashbackUndelivered(trip)
											? `${backName} not yet delivered`
											: `${backName} returned`}
								</span>
								<span>
									{formatMoney(
										trip.settlement === 'settled' && !cashbackUndelivered(trip)
											? trip.earned
											: trip.expected
									)} of {formatMoney(trip.cap)}
								</span>
							</p>
						</section>
					{/if}

					{#if view.payout}
						<StayPayoutCard payout={view.payout} />
					{:else if view.payout === undefined}
						<div class="payout-problem" role="alert">
							<p class="lede">We could not load your payout for this stay.</p>
							<Button variant="secondary" size="md" onclick={() => onreload()}>Try again</Button>
						</div>
					{/if}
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
	.guest,
	.photos,
	.payout-problem {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
	}
	.photos {
		padding-top: 32px;
		border-top: 1px solid var(--bg-hairline);
	}
	h2,
	h3,
	p {
		margin: 0;
	}
	h2 {
		font-size: 22px;
		font-weight: 500;
		letter-spacing: -0.03em;
	}
	h3 {
		font-size: 18px;
		font-weight: 600;
	}
	.lede {
		max-width: 65ch;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.5;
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
		margin: 0;
		color: var(--bg-trust-ink);
		font-size: 14px;
		font-weight: 500;
	}
	.error {
		color: var(--bg-error);
		font-size: 14px;
		line-height: 1.45;
	}
	.notice {
		width: 100%;
		max-width: 480px;
	}
	.shots {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(280px, 82%);
		align-self: stretch;
		align-items: start;
		gap: 14px;
		min-width: 0;
		padding: 4px;
		margin-inline: -4px;
		overflow-x: auto;
		scroll-snap-type: x proximity;
		scrollbar-width: none;
	}
	.item {
		min-width: 0;
		scroll-snap-align: start;
	}
	.notice {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
	}
	.item .frame {
		display: flex;
		align-items: center;
		justify-content: center;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		border-radius: var(--bg-radius-photo);
		background: var(--bg-sunken);
	}
	.frame img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding-top: 14px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
	}
	.note {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.row {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		width: 100%;
		max-width: 480px;
		font-size: 15px;
		font-variant-numeric: tabular-nums;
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
