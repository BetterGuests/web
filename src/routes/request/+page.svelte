<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { api, ApiError } from '#lib/api/api.ts';
	import {
		actOnBooking,
		formatRange,
		listMyBookings,
		type BookingDetail
	} from '#lib/api/bookings.ts';
	import { cancelStay, getCancellationOptions } from '#lib/api/cancellations.ts';
	import { readString } from '#lib/api/json.ts';
	import { loadBooked } from '#lib/api/availability.ts';
	import { loadQuote } from '#lib/api/pricing.ts';
	import { requireAccount } from '#lib/auth/authOverlay.svelte.ts';
	import { idCheckPath } from '#lib/auth/hostGate.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import { trackConversion } from '#lib/analytics/conversions.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { describeApiError, formatCents } from '#lib/requests/errors.ts';
	import { guestsLabel, nightsBetween } from '#lib/requests/nights.ts';
	import { findOverlapping, findSameStay, isConfirmedTrip } from '#lib/requests/otherTrip.ts';
	import { datesProblem, isoDay, requestQuery } from '#lib/requests/tripChange.ts';
	import { keepTrip } from '#lib/requests/tripMemory.ts';
	import { otterSendOff } from '#lib/otter/sendOff.ts';
	import type { ErrorMessage } from '#lib/requests/types.ts';
	import { useListingReturn } from '#lib/stays/listingReturn.ts';
	import { discountRow } from '#lib/stays/guestDiscount.ts';
	import { samePriceEachNight, tooShortFor, type Quote } from '#lib/stays/quote.ts';
	import type { BookedRange } from '#lib/stays/availability.ts';
	import { basicsPath } from '#lib/trust/status.ts';
	import { BOOKING_CANCELLED, REQUEST_CANCELLED, REQUEST_SENT } from '#lib/trips/notices.ts';
	import { tripCardPath } from '#lib/trips/trips.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';
	import DatesSheet from '#lib/components/DatesSheet.svelte';
	import GuestsSheet from '#lib/components/GuestsSheet.svelte';
	import OtherTripModal from '#lib/components/OtherTripModal.svelte';
	import SiteBarSlot from '#lib/components/SiteBarSlot.svelte';
	import type { PageProps } from './$types';

	type Phase = 'preparing' | 'ready' | 'error';

	const TRIP_OVERLAP = 'trip_overlap';
	const PRICE_CHANGED = 'price_changed';
	const APP_UPDATE_NEEDED = 'app_update_needed';
	const HOST_CHECKOUT_ONLY = 'host_checkout_only';

	let { data }: PageProps = $props();

	const stay = $derived(data.stay);
	const backToListing = useListingReturn(() => ({
		path: resolve('/stays/[id]', { id: stay.id })
	}));
	const nights = $derived(nightsBetween(data.start, data.end));

	let phase = $state<Phase>('preparing');
	let problem = $state<ErrorMessage | null>(null);
	let sending = $state(false);
	let otherTrip = $state<BookingDetail | null>(null);
	let otherCanCancel = $state(true);
	let otherOpen = $state(false);
	let cancelling = $state(false);
	let cancelError = $state('');
	let quote = $state<Quote | null>(null);
	let booked = $state<BookedRange[]>([]);
	let datesOpen = $state(false);
	let guestsOpen = $state(false);
	let draftStart = $state<Date | null>(null);
	let draftEnd = $state<Date | null>(null);
	const draftProblem = $derived(datesProblem(draftStart, draftEnd, data.stay.minimumNights));
	const changeLocked = $derived(phase === 'preparing' || sending);
	const onSendStep = $derived(page.state.requestStep === 'send');
	const step = $derived(phase === 'error' ? undefined : onSendStep ? 'send' : 'review');

	const onHostCheckout = $derived(quote?.directCheckout ?? false);
	const paysHere = $derived(quote?.paysHere ?? false);
	const sendLabel = $derived(paysHere ? 'Hold my card and request' : 'Send request');
	const evenNights = $derived(!quote || samePriceEachNight(quote));
	const money = (cents: number) => formatCents(cents, quote?.currency ?? 'USD');
	const discount = $derived(quote ? discountRow(quote, money) : null);
	const nightsTotal = $derived(quote ? money(quote.stayBeforeDiscountCents) : '');
	const total = $derived(quote ? money(quote.totalCents) : '');
	const perNight = $derived(
		quote && nights > 0 ? money(Math.round(quote.stayBeforeDiscountCents / nights)) : ''
	);

	function fail(message: ErrorMessage) {
		problem = message;
		phase = 'error';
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
			otherCanCancel = isConfirmedTrip(found.status)
				? (await getCancellationOptions(found.id)).canCancel
				: true;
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
		const confirmed = isConfirmedTrip(trip.status);
		try {
			if (confirmed) await cancelStay(trip.id);
			else await actOnBooking(trip.id, 'cancel');
		} catch (error) {
			cancelError = describeApiError(error).body;
			return;
		} finally {
			cancelling = false;
		}
		showToast(confirmed ? BOOKING_CANCELLED : REQUEST_CANCELLED, { tone: 'info' });
		otherTrip = null;
		otherOpen = false;
		await send();
	}

	function keepOtherTrip() {
		if (!otherTrip) return;
		otherTrip = null;
		void goto(resolve('/'), { replace: true });
	}

	async function loadPricing() {
		quote = await loadQuote(stay.id, data.start, data.end).catch((failure: unknown) => {
			console.warn('Could not load the quote', failure);
			return null;
		});
	}

	async function goToHostCheckout() {
		await goto(resolve('/stays/[id]', { id: stay.id }), { replace: true });
	}

	async function begin() {
		quote = null;
		problem = null;
		phase = 'preparing';
		keepTrip(currentTrip());

		if (!(await requireAccount())) {
			await goto(resolve('/stays/[id]', { id: stay.id }));
			return;
		}
		booked = await loadBooked(stay.id).catch((failure: unknown) => {
			console.warn('Could not load booked dates', failure);
			return [];
		});
		await loadPricing();
		if (onHostCheckout) {
			await goToHostCheckout();
			return;
		}
		const tooShort = tooShortFor(quote, nights);
		if (tooShort) {
			fail({ title: 'Those dates are too short.', body: tooShort, canRetry: false });
			return;
		}
		phase = 'ready';
	}

	async function send(event?: SubmitEvent) {
		event?.preventDefault();
		if (sending || phase !== 'ready') return;
		sending = true;
		let leaving = false;
		try {
			const booking = await api('/api/v1/bookings', {
				method: 'POST',
				body: {
					listing_id: stay.id,
					starts_on: data.start,
					ends_on: data.end,
					expected_total_cents: quote?.totalCents,
					...(paysHere ? { can_take_payment: true } : {})
				}
			});
			const checkoutUrl = readString(booking, 'checkout_url');
			if (checkoutUrl) {
				leaving = true;
				window.location.assign(checkoutUrl);
				return;
			}
			trackConversion('booking_requested');
			showToast(REQUEST_SENT, { tone: 'info' });
			otterSendOff();
			await goto(resolve(tripCardPath({ id: readString(booking, 'id') }) as '/'), {
				replace: true
			});
		} catch (error) {
			await handleSendError(error);
		} finally {
			sending = leaving;
		}
	}

	async function handleSendError(error: unknown) {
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
			await loadPricing();
			showToast('The price changed. Check the new total.');
			return;
		}
		if (error instanceof ApiError && error.code === HOST_CHECKOUT_ONLY) {
			await goToHostCheckout();
			return;
		}
		if (error instanceof ApiError && error.code === APP_UPDATE_NEEDED) {
			await loadPricing();
			showToast('This place takes payment here. Check the total, then try again.');
			return;
		}
		const message = describeApiError(error);
		if (message.needsBasics || message.needsIdCheck) {
			fail(message);
			return;
		}
		showToast(`${message.title} ${message.body}`);
	}

	function goToSend() {
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(page.url.href, { state: { requestStep: 'send' }, shallow: true }).then(() => {
			window.scrollTo({ top: 0 });
		});
	}

	function currentTrip() {
		return { listing: stay.id, start: data.start, end: data.end, guests: data.guests };
	}

	async function showTrip(change: { start?: string; end?: string; guests?: number }) {
		const trip = { ...currentTrip(), ...change };
		keepTrip(trip);
		const query = requestQuery(trip);
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(`${resolve('/request')}?${query}`, { replace: true });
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
		try {
			await showTrip({ start, end });
		} catch (error) {
			showToast(toastMessage(error));
			return;
		}
		await begin();
	}

	onMount(() => {
		void begin();
	});
</script>

<svelte:head>
	<title>Checkout · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<svelte:window
	onpageshow={(event: PageTransitionEvent) => {
		if (event.persisted) sending = false;
	}}
/>

{#if otherTrip}
	<OtherTripModal
		bind:open={otherOpen}
		trip={otherTrip}
		canCancel={otherCanCancel}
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
	<SiteBarSlot />
	<main class="page">
		<h1>Checkout</h1>

		<div class="request" data-step={step}>
			<div class="send">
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
					<form id="request-form" onsubmit={send} aria-label="Request">
						<section class="card">
							<h2>Send your request</h2>
							<p class="muted">
								{#if paysHere}
									Next, Stripe holds your card. You are charged only if the host accepts.
								{:else if quote}
									The host confirms your request, then you pay the host directly. Confirmed bookings
									are non-refundable.
								{:else}
									You pay only if the host accepts.
								{/if}
							</p>
							{#if quote}
								<p class="send-total"><span>Total USD</span><strong>{total}</strong></p>
							{/if}
						</section>
						<p class="muted note">
							By selecting the button, I agree to the
							<a href={resolve('/[slug]', { slug: 'terms' })} target="_blank">booking terms</a>.
						</p>
						<div class="inline-send">
							<Button
								type="submit"
								variant="dark"
								fullWidth
								loading={sending}
								disabled={phase !== 'ready'}
							>
								{sendLabel}
							</Button>
						</div>
					</form>
				{/if}
			</div>

			<aside class="summary" aria-label="Your stay">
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
						<h3>Next</h3>
						<p class="muted">
							{#if paysHere}
								Once your card is held, your host has 12 hours to answer. You are charged only if
								they accept.
							{:else if quote}
								Your host has 12 hours to answer. You are not charged here.
							{:else}
								Your host has 12 hours to answer. You pay only if they accept.
							{/if}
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
						{#if quote}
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
								<div class="sum">
									<dt>Total USD</dt>
									<dd>{total}</dd>
								</div>
							</dl>
						{:else if phase !== 'error'}
							<div role="status" aria-label="Working out your total">
								<Skeleton width="100%" height="16px" />
							</div>
						{/if}
					</div>
				</section>
			</aside>
		</div>
	</main>
</div>

{#if step}
	<div class="step-bar">
		<div
			class="track"
			role="progressbar"
			aria-label="Request progress"
			aria-valuemin={1}
			aria-valuemax={2}
			aria-valuenow={onSendStep ? 2 : 1}
			aria-valuetext={onSendStep ? 'Step 2 of 2: send' : 'Step 1 of 2: review'}
		>
			<span class="segment"><span class="fill"></span></span>
			<span class="segment"><span class="fill" class:empty={!onSendStep}></span></span>
		</div>
		<div class="bar-action">
			{#if onSendStep}
				<Button
					type="submit"
					form="request-form"
					variant="dark"
					fullWidth
					loading={sending}
					disabled={phase !== 'ready'}
				>
					{sendLabel}
				</Button>
			{:else}
				<Button variant="dark" fullWidth onclick={goToSend}>Next</Button>
			{/if}
		</div>
	</div>
{/if}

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
		align-items: center;
		width: 100%;
		overflow-x: clip;
	}
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		box-sizing: border-box;
		width: 100%;
		max-width: 1184px;
		padding: 24px var(--bg-page-x) 64px;
	}
	h1 {
		display: flex;
		grid-column: 1;
		grid-row: 1;
		align-items: center;
		min-height: 48px;
		margin: 0 0 28px;
		font-family: var(--bg-sans);
		font-size: clamp(28px, 4vw, 40px);
		font-weight: 500;
		letter-spacing: -0.04em;
		line-height: 1;
	}
	.request {
		grid-column: 1;
		grid-row: 2;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr);
		gap: 48px;
		align-items: start;
	}
	.send {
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
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.card h2 {
		margin: 0;
		font-size: 22px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.send .card {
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
		border-radius: var(--bg-radius-nested);
		corner-shape: var(--bg-corner);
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
	.send-total {
		display: none;
	}
	.step-bar {
		display: none;
	}
	@media (max-width: 820px) {
		.request {
			grid-column: 1 / -1;
			grid-template-columns: minmax(0, 1fr);
			gap: 24px;
		}
		.summary {
			order: -1;
		}
		.page {
			padding-bottom: calc(120px + env(safe-area-inset-bottom));
		}
		.request[data-step='review'] .send,
		.request[data-step='send'] .summary,
		.inline-send {
			display: none;
		}
		.request[data-step='send'] .send-total {
			display: flex;
			justify-content: space-between;
			gap: 12px;
			margin: 4px 0 0;
			padding-top: 14px;
			border-top: 1px solid var(--bg-hairline);
			font-size: 16px;
		}
		.step-bar {
			position: fixed;
			right: 0;
			bottom: 0;
			left: 0;
			z-index: 40;
			display: block;
			padding-bottom: max(12px, env(safe-area-inset-bottom));
			background: var(--bg-ground);
		}
		.track {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 6px;
		}
		.segment {
			height: 4px;
			overflow: hidden;
			background: var(--bg-hairline);
		}
		.fill {
			display: block;
			height: 100%;
			background: var(--bg-ink);
			transform-origin: left;
		}
		.fill.empty {
			scale: 0 1;
		}
		.bar-action {
			padding: 16px var(--bg-page-x) 0;
		}
	}
	@media (max-width: 820px) and (prefers-reduced-motion: no-preference) {
		.fill {
			transition: scale var(--motion-slow) var(--ease-out);
		}
	}
</style>
