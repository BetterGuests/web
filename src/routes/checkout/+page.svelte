<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Stripe, StripeElements, StripePaymentElement } from '@stripe/stripe-js';
	import { api, apiParsed } from '#lib/api/api.ts';
	import { actOnBooking, formatRange } from '#lib/api/bookings.ts';
	import { readNumber, readString } from '#lib/api/json.ts';
	import { getStripe } from '#lib/api/stripe.ts';
	import { requireAccount } from '#lib/auth/authOverlay.svelte.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import { formatMoney } from '#lib/cashback/bundles.ts';
	import { MAX_BACK } from '#lib/cashback/constants.ts';
	import { describeApiError, describeCardError, formatCents } from '#lib/checkout/errors.ts';
	import { guestsLabel, nightsBetween } from '#lib/checkout/nights.ts';
	import { brandAppearance } from '#lib/checkout/stripeAppearance.ts';
	import type { ErrorMessage } from '#lib/checkout/types.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import Footer from '#lib/components/Footer.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import type { PageProps } from './$types';

	type Phase = 'preparing' | 'ready' | 'error';

	interface Hold {
		amount_cents: number;
		client_secret: string;
		currency: string;
	}

	const PENDING_KEY = 'checkout-pending-booking';

	let { data }: PageProps = $props();

	const stay = $derived(data.stay);
	const nights = $derived(nightsBetween(data.start, data.end));

	let phase = $state<Phase>('preparing');
	let problem = $state<ErrorMessage | null>(null);
	let bookingId = $state('');
	let hold = $state<Hold | null>(null);
	let paying = $state(false);
	let paymentReady = $state(false);
	let cardError = $state('');
	let confirmed = false;
	let mount = $state<HTMLDivElement>();
	let stripe: Stripe | null = null;
	let elements: StripeElements | null = null;
	let paymentElement: StripePaymentElement | null = null;

	const total = $derived(hold ? formatCents(hold.amount_cents, hold.currency) : '');
	const perNight = $derived(
		hold && nights > 0 ? formatCents(Math.round(hold.amount_cents / nights), hold.currency) : ''
	);

	function parseHold(json: unknown): Hold {
		return {
			amount_cents: readNumber(json, 'amount_cents'),
			client_secret: readString(json, 'client_secret'),
			currency: readString(json, 'currency')
		};
	}

	async function releaseDates(id: string) {
		if (!id) return;
		try {
			await actOnBooking(id, 'cancel');
		} catch {
			return;
		}
	}

	async function releaseLeftover() {
		const leftover = sessionStorage.getItem(PENDING_KEY);
		if (!leftover) return;
		sessionStorage.removeItem(PENDING_KEY);
		await releaseDates(leftover);
	}

	function cardFormProblem(): ErrorMessage {
		return {
			title: 'Payments are not ready.',
			body: 'We could not load the card form. Please try again in a moment.',
			canRetry: true
		};
	}

	function fail(message: ErrorMessage) {
		problem = message;
		phase = 'error';
		const id = bookingId;
		bookingId = '';
		sessionStorage.removeItem(PENDING_KEY);
		void releaseDates(id);
	}

	async function begin() {
		paymentElement?.destroy();
		paymentElement = null;
		hold = null;
		problem = null;
		paymentReady = false;
		cardError = '';
		phase = 'preparing';

		if (!(await requireAccount())) {
			await goto(resolve('/stays/[id]', { id: stay.id }));
			return;
		}
		await releaseLeftover();

		try {
			const booking = await api('/api/v1/bookings', {
				method: 'POST',
				body: { listing_id: stay.id, starts_on: data.start, ends_on: data.end }
			});
			bookingId = readString(booking, 'id');
			sessionStorage.setItem(PENDING_KEY, bookingId);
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
			paymentElement = elements.create('payment', {
				layout: { type: 'tabs', defaultCollapsed: false },
				wallets: { applePay: 'auto', googlePay: 'auto' }
			});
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
		if (!stripe || !elements || paying || !bookingId) return;
		paying = true;
		cardError = '';
		const id = bookingId;

		const result = await stripe.confirmPayment({
			elements,
			confirmParams: { return_url: `${window.location.origin}/book/${id}/awaiting` },
			redirect: 'if_required'
		});

		if (result.error) {
			cardError = describeCardError(result.error);
			paying = false;
			return;
		}
		confirmed = true;
		sessionStorage.removeItem(PENDING_KEY);
		await goto(resolve('/book/[bookingId]/awaiting', { bookingId: id }));
	}

	beforeNavigate(() => {
		if (confirmed || !bookingId) return;
		const id = bookingId;
		bookingId = '';
		sessionStorage.removeItem(PENDING_KEY);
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

<div class="shell">
	<SiteBar />
	<main class="page">
		<header class="head">
			<a class="back" href={resolve('/stays/[id]', { id: stay.id })} aria-label="Back to the stay">
				<Icon name="back" size={18} />
			</a>
			<h1>Confirm and pay</h1>
		</header>

		<div class="checkout">
			<div class="pay">
				{#if phase === 'error' && problem}
					<section class="card" role="alert">
						<h2>{problem.title}</h2>
						<p class="muted">{problem.body}</p>
						<div class="actions">
							{#if problem.canRetry}
								<Button
									onclick={() => {
										void begin();
									}}>Try again</Button
								>
							{/if}
							<Button variant="ghost" href={resolve('/stays/[id]', { id: stay.id })}
								>Back to the stay</Button
							>
						</div>
					</section>
				{:else}
					<form onsubmit={pay} aria-label="Payment">
						<section class="card">
							<h2>Payment method</h2>
							<div class="element-wrap">
								<div bind:this={mount} class="element" class:ready={paymentReady}></div>
								{#if !paymentReady}
									<div class="skeleton" role="status" aria-label="Loading the card form">
										<Skeleton height="44px" radius="var(--bg-radius-input)" />
										<Skeleton height="62px" radius="var(--bg-radius-input)" />
										<div class="pair">
											<Skeleton height="62px" radius="var(--bg-radius-input)" />
											<Skeleton height="62px" radius="var(--bg-radius-input)" />
										</div>
										<Skeleton height="62px" radius="var(--bg-radius-input)" />
									</div>
								{/if}
							</div>
							{#if cardError}
								<p class="error" role="alert">{cardError}</p>
							{/if}
						</section>
						<p class="muted note">
							We hold {total || 'the total'} on your card now. You are charged only if your host approves.
							If they do not, the hold is released.
						</p>
						<p class="muted note">
							By selecting the button, I agree to the
							<a href={resolve('/[slug]', { slug: 'terms' })} target="_blank">booking terms</a>.
						</p>
						<Button type="submit" fullWidth loading={paying} disabled={!paymentReady || !hold}>
							Confirm and pay
						</Button>
					</form>
				{/if}
			</div>

			<aside class="summary" aria-label="Your stay">
				{#if stay.earnsMoneyBack}
					<p class="bonus">
						<svg
							width="22"
							height="22"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z" />
							<circle cx="8" cy="8" r="1.4" />
						</svg>
						<span>Get up to <b>{formatMoney(MAX_BACK)}</b> back for this stay</span>
					</p>
				{/if}
				<section class="card">
					<div class="stay">
						{#if stay.photos[0]}
							<img src={stay.photos[0]} alt="" width="96" height="96" />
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
						<h3>Free cancellation</h3>
						<p class="muted">
							Your host reviews your request first. Cancel any time before they approve.
						</p>
					</div>
					<div class="block">
						<h3>Dates</h3>
						<p>{formatRange(data.start, data.end)}</p>
					</div>
					<div class="block">
						<h3>Guests</h3>
						<p>{guestsLabel(data.guests)}</p>
					</div>
					<div class="block">
						<h3>Price details</h3>
						{#if hold}
							<dl>
								<div>
									<dt>{nights} {nights === 1 ? 'night' : 'nights'} × {perNight}</dt>
									<dd>{total}</dd>
								</div>
								<div class="sum">
									<dt>Total USD</dt>
									<dd>{total}</dd>
								</div>
							</dl>
						{:else if phase === 'error'}
							<p class="muted">Your total will show here.</p>
						{:else}
							<div class="lines" role="status" aria-label="Working out your total">
								<Skeleton height="18px" />
								<Skeleton height="18px" />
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
		overflow-x: hidden;
	}
	.page {
		box-sizing: border-box;
		width: 100%;
		max-width: 1120px;
		padding: 24px var(--bg-page-x) 64px;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 16px;
		margin-bottom: 28px;
	}
	.head h1 {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: clamp(28px, 4vw, 40px);
		font-weight: 500;
		letter-spacing: -0.04em;
		line-height: 1.1;
	}
	.back {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 44px;
		height: 44px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink);
	}
	.back:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.checkout {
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
		padding: 24px;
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
		gap: 10px;
		margin: 0;
		padding: 16px;
		border-radius: var(--bg-radius-photo);
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
		font-size: 16px;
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
		position: relative;
		min-height: 200px;
	}
	.element {
		opacity: 0;
	}
	.element.ready {
		opacity: 1;
		transition: opacity var(--bg-card-time) var(--bg-card-ease);
	}
	.skeleton {
		position: absolute;
		inset: 0 0 auto 0;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
	.foot {
		box-sizing: border-box;
		width: 100%;
		padding: 0 var(--bg-page-x) 16px;
	}
	@media (max-width: 820px) {
		.checkout {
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
</style>
