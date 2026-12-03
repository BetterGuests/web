<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { onMount, tick } from 'svelte';
	import { beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Stripe, StripeElements, StripePaymentElement } from '@stripe/stripe-js';
	import { api, ApiError, apiParsed } from '#lib/api/api.ts';
	import {
		actOnBooking,
		formatRange,
		listMyBookings,
		type BookingDetail
	} from '#lib/api/bookings.ts';
	import { cancelStay, getCancellationOptions } from '#lib/api/cancellations.ts';
	import { readNumber, readString } from '#lib/api/json.ts';
	import { getStripe } from '#lib/api/stripe.ts';
	import { requireAccount } from '#lib/auth/authOverlay.svelte.ts';
	import { idCheckPath } from '#lib/auth/hostGate.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import { formatMoney } from '#lib/cashback/bundles.ts';
	import { earnableBack, offeredBack } from '#lib/cashback/constants.ts';
	import { nightlyPrice } from '#lib/stays/stayPricing.ts';
	import { loadQuote } from '#lib/api/pricing.ts';
	import { discountRow } from '#lib/stays/guestDiscount.ts';
	import { samePriceEachNight, tooShortFor, type Quote } from '#lib/stays/quote.ts';
	import { describeApiError, describeCardError, formatCents } from '#lib/checkout/errors.ts';
	import { basicsPath } from '#lib/trust/status.ts';
	import { findOverlapping, findSameStay, isPaidTrip } from '#lib/checkout/otherTrip.ts';
	import { guestsLabel, nightsBetween } from '#lib/checkout/nights.ts';
	import { checkoutQuery, datesProblem, isoDay, keepsDates } from '#lib/checkout/tripChange.ts';
	import { keepTrip, trackRelease } from '#lib/checkout/tripMemory.ts';
	import { loadBooked } from '#lib/api/availability.ts';
	import type { BookedRange } from '#lib/stays/availability.ts';
	import { brandAppearance } from '#lib/checkout/stripeAppearance.ts';
	import { PAYMENT_ELEMENT_OPTIONS } from '#lib/checkout/paymentElement.ts';
	import LiveCardForm from '#lib/components/LiveCardForm.svelte';
	import Segmented from '#lib/brand/components/Segmented.svelte';
	import {
		EMPTY_LIVE_CARD,
		readyToPay,
		type CardConfirm,
		type LiveCardState
	} from '#lib/checkout/liveCard.ts';
	import { PENDING_BOOKING_KEY } from '#lib/checkout/redirectReturn.ts';
	import { useListingReturn } from '#lib/stays/listingReturn.ts';
	import { bookingCancelledNotice, REQUEST_CANCELLED } from '#lib/trips/notices.ts';
	import { tripCardPath } from '#lib/trips/trips.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';
	import { trackConversion } from '#lib/analytics/conversions.ts';
	import type { ErrorMessage } from '#lib/checkout/types.ts';
	import {
		resultForError,
		resultForStatus,
		type PaymentResult
	} from '#lib/checkout/paymentResult.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import type { CancellationOptions } from '#lib/trips/types.ts';
	import DatesSheet from '#lib/components/DatesSheet.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import GuestsSheet from '#lib/components/GuestsSheet.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import OtherTripModal from '#lib/components/OtherTripModal.svelte';
	import PaymentStatus from '#lib/components/PaymentStatus.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import type { PageProps } from './$types';

	type Phase = 'preparing' | 'ready' | 'error';

	interface Hold {
		amount_cents: number;
		cleaning_fee_cents: number;
		client_secret: string;
		currency: string;
	}

	const TRIP_OVERLAP = 'trip_overlap';
	const PRICE_CHANGED = 'price_changed';

	let { data }: PageProps = $props();

	const stay = $derived(data.stay);
	const backToListing = useListingReturn(() => ({
		path: resolve('/stays/[id]', { id: stay.id })
	}));
	const nights = $derived(nightsBetween(data.start, data.end));

	let phase = $state<Phase>('preparing');
	let problem = $state<ErrorMessage | null>(null);
	let bookingId = $state('');
	let otherTrip = $state<BookingDetail | null>(null);
	let otherPaid = $state<CancellationOptions | null>(null);
	let otherOpen = $state(false);
	let cancelling = $state(false);
	let cancelError = $state('');
	let hold = $state<Hold | null>(null);
	let quote = $state<Quote | null>(null);
	let result = $state<PaymentResult | null>(null);
	let resultDetail = $state('');
	const paying = $derived(result === 'processing');
	let paymentReady = $state(false);
	let cardError = $state('');
	let confirmed = false;
	let mount = $state<HTMLDivElement>();
	let stripe: Stripe | null = null;
	let elements: StripeElements | null = null;
	let paymentElement: StripePaymentElement | null = null;
	// "Card" is the black card over Stripe's own card fields; "Other ways to pay"
	// is Stripe's Payment Element (Klarna, Afterpay, wallets). Both confirm the
	// same PaymentIntent through Stripe.
	let payWith = $state('card');
	let confirmCard: CardConfirm | null = null;
	let cardState = $state(EMPTY_LIVE_CARD);
	const PAY_OPTIONS = [
		{ value: 'card', label: 'Card' },
		{ value: 'other', label: 'Other ways to pay' }
	];
	let booked = $state<BookedRange[]>([]);
	let datesOpen = $state(false);
	let guestsOpen = $state(false);
	let draftStart = $state<Date | null>(null);
	let draftEnd = $state<Date | null>(null);
	const draftProblem = $derived(datesProblem(draftStart, draftEnd, data.stay.minimumNights));
	const changeLocked = $derived(phase === 'preparing' || result !== null);

	const cleaningFee = $derived(
		hold
			? hold.cleaning_fee_cents / 100
			: quote
				? quote.cleaningFeeCents / 100
				: data.stay.cleaningFee
	);
	const quotedNights = $derived(quote ? quote.stayCents / 100 : nightlyPrice(data.stay) * nights);
	const evenNights = $derived(!quote || samePriceEachNight(quote));
	const maxBack = $derived(
		earnableBack(
			hold ? hold.amount_cents / 100 : quotedNights,
			offeredBack(data.stay.cashBack),
			cleaningFee
		)
	);
	const discount = $derived(
		hold && quote
			? discountRow(quote, (cents) => formatCents(cents, hold?.currency ?? 'USD'))
			: null
	);
	const nightsBeforeCents = $derived(
		discount && quote
			? quote.stayBeforeDiscountCents
			: (hold?.amount_cents ?? 0) - (hold?.cleaning_fee_cents ?? 0)
	);
	const nightsTotal = $derived(hold ? formatCents(nightsBeforeCents, hold.currency) : '');
	const total = $derived(hold ? formatCents(hold.amount_cents, hold.currency) : '');
	const perNight = $derived(
		hold && nights > 0 ? formatCents(Math.round(nightsBeforeCents / nights), hold.currency) : ''
	);

	function parseHold(json: unknown): Hold {
		return {
			amount_cents: readNumber(json, 'amount_cents'),
			cleaning_fee_cents: readNumber(json, 'cleaning_fee_cents'),
			client_secret: readString(json, 'client_secret'),
			currency: readString(json, 'currency')
		};
	}

	async function releaseDates(id: string) {
		if (!id) return;
		const cancel = actOnBooking(id, 'cancel');
		trackRelease(cancel);
		try {
			await cancel;
		} catch {
			return;
		}
	}

	async function releaseLeftover() {
		const leftover = sessionStorage.getItem(PENDING_BOOKING_KEY);
		if (!leftover) return;
		sessionStorage.removeItem(PENDING_BOOKING_KEY);
		await releaseDates(leftover);
	}

	function cardFormProblem(): ErrorMessage {
		return {
			title: 'Payments are not ready.',
			body: 'The card form didn’t load. Try again.',
			canRetry: true
		};
	}

	function fail(message: ErrorMessage) {
		problem = message;
		phase = 'error';
		const id = bookingId;
		bookingId = '';
		sessionStorage.removeItem(PENDING_BOOKING_KEY);
		void releaseDates(id);
	}

	function datesTaken() {
		fail({
			title: 'Those dates are taken.',
			body: 'Pick other dates.',
			canRetry: false
		});
	}

	async function pauseForOtherTrip(error: ApiError) {
		try {
			const bookings = await listMyBookings();
			const asked = findSameStay(bookings, stay.id, data.start, data.end);
			if (asked) {
				await goto(resolve(tripCardPath(asked) as '/'), { replace: true });
				return;
			}
			const found = findOverlapping(bookings, data.start, data.end);
			if (!found) {
				fail(describeApiError(error));
				return;
			}
			otherPaid = isPaidTrip(found.status) ? await getCancellationOptions(found.id) : null;
			otherTrip = found;
			otherOpen = true;
		} catch (failure) {
			fail(describeApiError(failure));
		}
	}

	async function cancelOtherTrip() {
		const trip = otherTrip;
		if (!trip || cancelling) return;
		cancelling = true;
		cancelError = '';
		let notice = REQUEST_CANCELLED;
		try {
			if (otherPaid) {
				const { cancellation, currency } = await cancelStay(trip.id, otherPaid.refundCents);
				const refundCents = cancellation?.refundCents ?? 0;
				notice = bookingCancelledNotice(
					'guest',
					refundCents > 0 ? formatCents(refundCents, currency) : undefined
				);
			} else await actOnBooking(trip.id, 'cancel');
		} catch (error) {
			cancelError = describeApiError(error).body;
			if (otherPaid) {
				otherPaid = await getCancellationOptions(trip.id).catch(() => otherPaid);
			}
			return;
		} finally {
			cancelling = false;
		}
		showToast(notice, { tone: 'info' });
		otherTrip = null;
		otherOpen = false;
		await begin();
	}

	function keepOtherTrip() {
		if (!otherTrip) return;
		otherTrip = null;
		void goto(resolve('/'), { replace: true });
	}

	async function begin() {
		paymentElement?.destroy();
		paymentElement = null;
		hold = null;
		quote = null;
		problem = null;
		otherTrip = null;
		otherOpen = false;
		cancelError = '';
		paymentReady = false;
		cardError = '';
		result = null;
		phase = 'preparing';
		keepTrip(currentTrip());

		if (!(await requireAccount())) {
			await goto(resolve('/stays/[id]', { id: stay.id }));
			return;
		}
		await releaseLeftover();
		booked = await loadBooked(stay.id).catch((failure: unknown) => {
			console.warn('Could not load booked dates', failure);
			return [];
		});

		quote = await loadQuote(stay.id, data.start, data.end).catch((failure: unknown) => {
			console.warn('Could not load the quote', failure);
			return null;
		});
		const tooShort = tooShortFor(quote, nights);
		if (tooShort) {
			fail({ title: 'Those dates are too short.', body: tooShort, canRetry: false });
			return;
		}

		try {
			const booking = await api('/api/v1/bookings', {
				method: 'POST',
				body: {
					listing_id: stay.id,
					starts_on: data.start,
					ends_on: data.end,
					expected_total_cents: quote?.totalCents
				}
			});
			bookingId = readString(booking, 'id');
			sessionStorage.setItem(PENDING_BOOKING_KEY, bookingId);
			hold = await apiParsed(
				'/api/v1/payments/checkout',
				{ method: 'POST', body: { booking_id: bookingId } },
				parseHold
			);
		} catch (error) {
			const returnTo = `${page.url.pathname}${page.url.search}`;
			if (ageConfirmationPath(error, returnTo)) {
				await goto(resolve(`/confirm-age?next=${encodeURIComponent(returnTo)}`));
				return;
			}
			if (error instanceof ApiError && error.code === TRIP_OVERLAP) {
				await pauseForOtherTrip(error);
				return;
			}
			if (error instanceof ApiError && error.code === PRICE_CHANGED) {
				fail({
					title: 'The price changed.',
					body: 'Try again to see the new total.',
					canRetry: true
				});
				return;
			}
			if (error instanceof ApiError && error.status === 409 && !bookingId) {
				datesTaken();
				return;
			}
			fail(describeApiError(error));
			return;
		}

		stripe = await getStripe(page.data.stripePublishableKey as string | undefined);
		if (!stripe) {
			fail(cardFormProblem());
			return;
		}
		phase = 'ready';
		try {
			elements = stripe.elements({
				clientSecret: hold.client_secret,
				appearance: brandAppearance()
			});
			paymentElement = elements.create('payment', PAYMENT_ELEMENT_OPTIONS);
			paymentElement.on('ready', () => {
				paymentReady = true;
			});
			paymentElement.on('change', () => {
				cardError = '';
			});
			paymentElement.on('loaderror', () => {
				fail(cardFormProblem());
			});
			await tick();
			if (mount) paymentElement.mount(mount);
		} catch {
			fail(cardFormProblem());
		}
	}

	async function pay(event: SubmitEvent) {
		event.preventDefault();
		if (!stripe || !elements || result || !bookingId || !hold) return;
		if (payWith === 'card' && !confirmCard) return;
		cardError = '';
		resultDetail = '';
		result = 'processing';

		let reached: PaymentResult | null;
		try {
			const outcome =
				payWith === 'card' && confirmCard
					? await confirmCard(hold.client_secret)
					: await stripe.confirmPayment({
							elements,
							confirmParams: { return_url: `${window.location.origin}/book/${bookingId}` },
							redirect: 'if_required'
						});
			if (outcome.error) {
				reached = resultForError(outcome.error);
				if (!reached) cardError = describeCardError(outcome.error);
				else if (reached === 'failed') resultDetail = describeCardError(outcome.error);
			} else {
				reached = resultForStatus(outcome.paymentIntent.status);
			}
		} catch {
			reached = 'offline';
		}
		if (reached === 'success' || reached === 'delayed') {
			confirmed = true;
			sessionStorage.removeItem(PENDING_BOOKING_KEY);
			trackConversion('booking_requested');
		}
		result = reached;
	}

	async function onResultPrimary() {
		if (result === 'success' || result === 'delayed') {
			await goto(resolve(tripCardPath({ id: bookingId }) as '/'), { replace: true });
			return;
		}
		result = null;
	}

	async function leaveToStay() {
		result = null;
		await goto(resolve('/stays/[id]', { id: stay.id }));
	}

	function currentTrip() {
		return { listing: stay.id, start: data.start, end: data.end, guests: data.guests };
	}

	async function showTrip(change: { start?: string; end?: string; guests?: number }) {
		const trip = { ...currentTrip(), ...change };
		keepTrip(trip);
		const query = checkoutQuery(trip);
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(`${resolve('/checkout')}?${query}`, { replace: true });
	}

	function openDates() {
		draftStart = new Date(`${data.start}T00:00`);
		draftEnd = new Date(`${data.end}T00:00`);
		datesOpen = true;
	}

	async function changeDates() {
		if (!draftStart || !draftEnd || changeLocked) return;
		const start = isoDay(draftStart);
		const end = isoDay(draftEnd);
		if (start === data.start && end === data.end) return;
		const before = phase;
		phase = 'preparing';
		if (bookingId) {
			try {
				await actOnBooking(bookingId, 'cancel');
			} catch (error) {
				phase = before;
				showToast(toastMessage(error));
				return;
			}
			bookingId = '';
			sessionStorage.removeItem(PENDING_BOOKING_KEY);
		}
		await showTrip({ start, end });
		await begin();
	}

	beforeNavigate(({ to, willUnload }) => {
		const leavingForProvider = willUnload && result === 'processing';
		if (confirmed || leavingForProvider || !bookingId) return;
		const stayingPut = !willUnload && to?.url.pathname === page.url.pathname;
		if (stayingPut && keepsDates(to.url.searchParams, currentTrip())) return;
		const id = bookingId;
		bookingId = '';
		sessionStorage.removeItem(PENDING_BOOKING_KEY);
		void releaseDates(id);
	});

	onMount(() => {
		void begin();
		return () => paymentElement?.destroy();
	});
</script>

<svelte:head>
	<title>Confirm and pay · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<PaymentStatus
	{result}
	detail={resultDetail}
	onprimary={() => {
		void onResultPrimary();
	}}
	onsecondary={() => {
		void leaveToStay();
	}}
/>

{#if otherTrip}
	<OtherTripModal
		bind:open={otherOpen}
		trip={otherTrip}
		paid={otherPaid}
		busy={cancelling}
		error={cancelError}
		oncancel={() => {
			void cancelOtherTrip();
		}}
		onkeep={keepOtherTrip}
	/>
{/if}

<DatesSheet
	bind:open={datesOpen}
	bind:start={draftStart}
	bind:end={draftEnd}
	{booked}
	doneLabel="Save dates"
	problem={draftProblem}
	ondone={() => {
		void changeDates();
	}}
/>

<GuestsSheet
	bind:open={guestsOpen}
	guests={data.guests}
	maxGuests={stay.guests}
	onsave={(guests: number) => {
		void showTrip({ guests });
	}}
/>

<div class="shell">
	<SiteBar />
	<main class="page">
		<a
			class="back"
			href={resolve('/stays/[id]', { id: stay.id })}
			aria-label="Back to the stay"
			onclick={backToListing}
		>
			<Icon name="back" size={20} />
		</a>
		<h1>Confirm and pay</h1>

		<div class="checkout">
			<div class="pay">
				{#if phase === 'error' && problem}
					<section class="card" role="alert">
						<h2>{problem.title}</h2>
						<p class="muted">{problem.body}</p>
						<div class="actions">
							{#if problem.needsBasics}
								<Button
									fullWidth
									href={resolve(basicsPath(`${page.url.pathname}${page.url.search}`) as '/')}
								>
									Finish my account
								</Button>
							{:else if problem.needsIdCheck}
								<Button
									size="md"
									fullWidth
									href={resolve(idCheckPath(`${page.url.pathname}${page.url.search}`) as '/')}
								>
									Verify my ID
								</Button>
							{:else if problem.canRetry}
								<Button
									size="md"
									onclick={() => {
										void begin();
									}}>Try again</Button
								>
							{/if}
							<Button
								size="md"
								variant="ghost"
								fullWidth
								href={resolve('/stays/[id]', { id: stay.id })}
								onclick={backToListing}
							>
								Back to the stay
							</Button>
						</div>
					</section>
				{:else}
					<form onsubmit={pay} aria-label="Payment">
						<section class="card">
							<h2>Payment method</h2>
							<Segmented options={PAY_OPTIONS} bind:value={payWith} label="How to pay" />
							{#if payWith === 'card'}
								<LiveCardForm
									onconfirm={(confirm: CardConfirm) => {
										confirmCard = confirm;
									}}
									publishableKey={page.data.stripePublishableKey as string | undefined}
									{total}
									onstate={(state: LiveCardState) => {
										cardState = state;
									}}
								/>
							{/if}
							<div class="element-wrap" class:hidden={payWith === 'card'}>
								<div bind:this={mount} class="element" class:ready={paymentReady}></div>
								{#if !paymentReady}
									<div class="skeleton" role="status" aria-label="Loading the card form">
										<div class="field">
											<Skeleton width="104px" height="12px" />
											<Skeleton height="60px" radius="var(--bg-radius-input)" />
										</div>
										<div class="pair">
											<div class="field">
												<Skeleton width="96px" height="12px" />
												<Skeleton height="60px" radius="var(--bg-radius-input)" />
											</div>
											<div class="field">
												<Skeleton width="72px" height="12px" />
												<Skeleton height="60px" radius="var(--bg-radius-input)" />
											</div>
										</div>
										<div class="field">
											<Skeleton width="64px" height="12px" />
											<Skeleton height="60px" radius="var(--bg-radius-input)" />
										</div>
										<div class="field">
											<Skeleton width="72px" height="12px" />
											<Skeleton height="60px" radius="var(--bg-radius-input)" />
										</div>
									</div>
								{/if}
							</div>
							<ErrorToast message={cardError} />
						</section>
						<p class="muted note">
							{total || 'The total'} is held now. Charged only if your host approves; otherwise the hold
							is released.
						</p>
						<p class="muted note">
							By selecting the button, I agree to the
							<a href={resolve('/[slug]', { slug: 'terms' })} target="_blank">booking terms</a>.
						</p>
						<Button
							type="submit"
							fullWidth
							loading={paying}
							disabled={!hold || (payWith === 'card' ? !readyToPay(cardState) : !paymentReady)}
						>
							Confirm and pay
						</Button>
					</form>
				{/if}
			</div>

			<aside class="summary" aria-label="Your stay">
				{#if stay.earnsMoneyBack}
					<p class="bonus">
						<img src="/icons/deal-tag.webp" alt="" width="40" height="51" draggable="false" />
						<span>
							{cleaningFee > 0
								? `Get your ${formatMoney(maxBack)} cleaning fee back`
								: `Get up to ${formatMoney(maxBack)} back`}
						</span>
					</p>
				{/if}
				<section class="card">
					<div class="stay">
						{#if stay.cardPhotos[0]}
							<img src={stay.cardPhotos[0]} alt="" width="96" height="96" />
						{/if}
						<div>
							<h2>{stay.title}</h2>
							<p class="muted">{stay.location}</p>
							{#if stay.rating !== null && stay.reviewCount > 0}
								<p class="muted">★ {stay.rating.toFixed(2)} ({stay.reviewCount})</p>
							{/if}
						</div>
					</div>
					<div class="block">
						<h3>Cancellation</h3>
						<p class="muted">
							Your host has 12 hours to answer. Full refund if you cancel within 4 hours of
							approval, or 5 or more days before check-in. After that you get half
							{cleaningFee > 0 ? 'of the nightly price back, plus the whole cleaning fee' : 'back'}.
							No automatic refund after check-in. Entry details show once free cancellation has
							ended.
						</p>
					</div>
					<div class="block changeable">
						<div>
							<h3>Dates</h3>
							<p>{formatRange(data.start, data.end)}</p>
						</div>
						<Button
							variant="secondary"
							size="sm"
							aria-label="Change dates"
							disabled={changeLocked}
							onclick={openDates}>Change</Button
						>
					</div>
					<div class="block changeable">
						<div>
							<h3>Guests</h3>
							<p>{guestsLabel(data.guests)}</p>
						</div>
						<Button
							variant="secondary"
							size="sm"
							aria-label="Change guests"
							disabled={changeLocked}
							onclick={() => (guestsOpen = true)}>Change</Button
						>
					</div>
					<div class="block">
						<h3>Price details</h3>
						{#if hold}
							<dl>
								<div>
									<dt>
										{nights}
										{nights === 1 ? 'night' : 'nights'}{evenNights ? ` × ${perNight}` : ''}
									</dt>
									<dd>{nightsTotal}</dd>
								</div>
								{#if discount}
									<div>
										<dt>{discount.label}</dt>
										<dd>{discount.amount}</dd>
									</div>
								{/if}
								{#if hold.cleaning_fee_cents > 0}
									<div>
										<dt>Cleaning fee</dt>
										<dd>{formatCents(hold.cleaning_fee_cents, hold.currency)}</dd>
									</div>
								{/if}
								<div class="sum">
									<dt>Total USD</dt>
									<dd>{total}</dd>
								</div>
							</dl>
							{#if hold.cleaning_fee_cents > 0}
								<p class="muted">
									Send a photo of each chore within 24 hours of checkout to get the cleaning fee
									back. Your host keeps the share for missing or rejected photos.
								</p>
							{/if}
						{:else if phase !== 'error'}
							<div class="lines" role="status" aria-label="Working out your total">
								<div class="line">
									<Skeleton width="45%" height="14px" />
									<Skeleton width="64px" height="14px" />
								</div>
								<div class="line sum">
									<Skeleton width="88px" height="16px" />
									<Skeleton width="72px" height="16px" />
								</div>
							</div>
						{/if}
					</div>
				</section>
			</aside>
		</div>
	</main>
	<div class="foot"><Footer /></div>
</div>

<style>
	.element-wrap.hidden {
		display: none;
	}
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
		align-items: center;
		width: 100%;
		overflow-x: clip;
	}
	.page {
		display: grid;
		grid-template-columns: var(--back-size) minmax(0, 1fr);
		column-gap: var(--back-gap);
		box-sizing: border-box;
		width: 100%;
		max-width: 1184px;
		padding: 24px var(--bg-page-x) 64px;
		--back-size: 48px;
		--back-gap: 20px;
		--back-top: 84px;
	}
	h1 {
		display: flex;
		grid-column: 2;
		grid-row: 1;
		align-items: center;
		min-height: var(--back-size);
		margin: 0 0 28px;
		font-family: var(--bg-sans);
		font-size: clamp(28px, 4vw, 40px);
		font-weight: 500;
		letter-spacing: -0.04em;
		line-height: 1;
	}
	.back {
		position: sticky;
		top: var(--back-top);
		z-index: 5;
		display: flex;
		grid-column: 1;
		grid-row: 1 / span 2;
		align-items: center;
		align-self: start;
		justify-content: center;
		width: var(--back-size);
		height: var(--back-size);
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink);
	}
	.back:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.checkout {
		grid-column: 2;
		grid-row: 2;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr);
		gap: 48px;
		align-items: start;
	}
	.pay {
		min-width: 0;
	}
	.summary {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 16px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.card h2 {
		margin: 0;
		font-size: 22px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.bonus {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 14px;
		margin: 0;
		padding: 16px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-verified-bg);
		color: var(--bg-primary);
		font-size: 16px;
		font-weight: 500;
	}
	.bonus img {
		flex: none;
		width: 40px;
		height: 51px;
		object-fit: contain;
	}
	.pay .card {
		border: 1.5px solid var(--bg-hairline);
		background: transparent;
		box-shadow: none;
	}
	.summary .card {
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
	}
	.stay {
		display: flex;
		align-items: flex-start;
		gap: 16px;
	}
	.stay img {
		flex: none;
		width: 96px;
		height: 96px;
		border-radius: var(--bg-radius-chip);
		object-fit: cover;
	}
	.stay h2 {
		margin: 0 0 4px;
		font-size: 20px;
	}
	.stay p {
		margin: 0;
	}
	.block {
		padding-top: 14px;
		border-top: 1px solid var(--bg-hairline);
	}
	.changeable {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}
	.block h3 {
		margin: 0 0 4px;
		font-size: 16px;
		font-weight: 600;
	}
	.block p {
		margin: 0;
		font-size: 15px;
	}
	dl {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
	}
	dl div {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		font-size: 15px;
	}
	dt,
	dd {
		margin: 0;
	}
	.sum {
		padding-top: 10px;
		border-top: 1px solid var(--bg-hairline);
		font-weight: 600;
	}
	.lines {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding-top: 4px;
	}
	.line {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
	.muted {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
	}
	.note {
		margin: 14px 2px 0;
	}
	.note:last-of-type {
		margin-bottom: 18px;
	}
	.note a {
		color: inherit;
	}
	.element-wrap {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}
	.element-wrap > * {
		grid-area: 1 / 1;
		min-width: 0;
	}
	.element {
		opacity: 0;
	}
	.element.ready {
		opacity: 1;
		transition: opacity var(--bg-card-time) var(--bg-card-ease);
	}
	.skeleton {
		display: flex;
		flex-direction: column;
		gap: 20px;
		align-self: start;
	}
	.actions {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.actions :global(.bg-button.ghost) {
		text-decoration: none;
	}
	.actions :global(.bg-button.ghost:hover) {
		background: var(--bg-sunken);
	}
	.foot {
		box-sizing: border-box;
		width: 100%;
		padding: 0 var(--bg-page-x) 16px;
	}
	@media (max-width: 820px) {
		.page {
			--back-size: 44px;
			--back-gap: 12px;
			--back-top: 76px;
		}
		.back {
			box-shadow: var(--bg-shadow-floating);
		}
		.checkout {
			grid-column: 1 / -1;
			grid-template-columns: minmax(0, 1fr);
			gap: 24px;
		}
		.summary {
			order: -1;
		}
		.foot {
			padding: 0;
		}
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 14px;
	}
</style>
