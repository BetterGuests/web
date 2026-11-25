<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Stripe, StripeElements, StripePaymentElement } from '@stripe/stripe-js';
	import { api, apiParsed } from '#lib/api/api.ts';
	import { actOnBooking, formatRange } from '#lib/api/bookings.ts';
	import { readNumber, readString } from '#lib/api/json.ts';
	import { getStripe } from '#lib/api/stripe.ts';
	import { requireAccount } from '#lib/auth/authOverlay.svelte.ts';
	import { Button } from '#lib/brand/index.ts';
	import { formatMoney } from '#lib/cashback/bundles.ts';
	import { MAX_BACK } from '#lib/cashback/constants.ts';
	import { checkout, closeCheckout } from '#lib/checkout/checkoutOverlay.svelte.ts';
	import { describeApiError, describeCardError, formatCents } from '#lib/checkout/errors.ts';
	import { guestsLabel, nightsBetween } from '#lib/checkout/nights.ts';
	import type { ErrorMessage } from '#lib/checkout/types.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import Modal from '#lib/components/Modal.svelte';

	type Phase = 'idle' | 'preparing' | 'ready' | 'error';

	interface Hold {
		amount_cents: number;
		client_secret: string;
		currency: string;
	}

	let open = $derived(checkout.isOpen);
	let phase = $state<Phase>('idle');
	let problem = $state<ErrorMessage | null>(null);
	let bookingId = $state('');
	let hold = $state<Hold | null>(null);
	let paying = $state(false);
	let paymentReady = $state(false);
	let cardError = $state('');
	let confirmed = false;
	let handledSession = 0;
	let mount = $state<HTMLDivElement>();
	let stripe: Stripe | null = null;
	let elements: StripeElements | null = null;
	let paymentElement: StripePaymentElement | null = null;

	const request = $derived(checkout.request);
	const nights = $derived(request ? nightsBetween(request.start, request.end) : 0);
	const total = $derived(hold ? formatCents(hold.amount_cents, hold.currency) : '');
	const perNight = $derived(
		hold && nights > 0 ? formatCents(Math.round(hold.amount_cents / nights), hold.currency) : ''
	);

	$effect(() => {
		if (checkout.isOpen && checkout.session !== handledSession) {
			handledSession = checkout.session;
			void begin();
		}
	});

	function parseHold(json: unknown): Hold {
		return {
			amount_cents: readNumber(json, 'amount_cents'),
			client_secret: readString(json, 'client_secret'),
			currency: readString(json, 'currency')
		};
	}

	function stripeAppearance() {
		const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		return {
			theme: 'flat',
			variables: {
				fontFamily: 'Geist, system-ui, sans-serif',
				colorPrimary: dark ? '#f2ede4' : '#1f1b16',
				colorBackground: dark ? '#29241f' : '#f2ede4',
				colorText: dark ? '#f2ede4' : '#1f1b16',
				colorTextSecondary: dark ? '#b9b0a3' : '#5e574d',
				colorDanger: dark ? '#e59a86' : '#9b3f2a',
				borderRadius: '16px',
				spacingUnit: '4px'
			}
		} as const;
	}

	function reset() {
		paymentElement?.destroy();
		paymentElement = null;
		elements = null;
		hold = null;
		bookingId = '';
		confirmed = false;
		paying = false;
		paymentReady = false;
		cardError = '';
		problem = null;
		phase = 'idle';
	}

	async function begin() {
		const current = checkout.request;
		if (!current) return;
		reset();
		phase = 'preparing';

		if (!(await requireAccount())) {
			closeCheckout();
			return;
		}

		try {
			const booking = await api('/api/v1/bookings', {
				method: 'POST',
				body: { listing_id: current.listingId, starts_on: current.start, ends_on: current.end }
			});
			bookingId = readString(booking, 'id');
			hold = await apiParsed(
				'/api/v1/payments/checkout',
				{ method: 'POST', body: { booking_id: bookingId } },
				parseHold
			);
		} catch (error) {
			const returnTo = `${page.url.pathname}${page.url.search}`;
			if (ageConfirmationPath(error, returnTo)) {
				closeCheckout();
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
				appearance: stripeAppearance()
			});
			paymentElement = elements.create('payment', { layout: 'tabs' });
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
		void releaseDates();
	}

	async function releaseDates() {
		const id = bookingId;
		bookingId = '';
		if (!id) return;
		try {
			await actOnBooking(id, 'cancel');
		} catch {
			return;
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
		closeCheckout();
		await goto(resolve('/book/[bookingId]/awaiting', { bookingId: id }));
	}

	function onclose() {
		closeCheckout();
		if (!confirmed) void releaseDates();
		reset();
	}
</script>

<Modal bind:open title="Confirm and pay" wide {onclose}>
	{#if request}
		<div class="checkout">
			<div class="summary">
				{#if request.earnsMoneyBack}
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
				<section class="card" aria-label="Your stay">
					<div class="stay">
						{#if request.photo}
							<img src={request.photo} alt="" width="96" height="96" />
						{/if}
						<div class="stay-text">
							<h3>{request.title}</h3>
							<p class="muted">{request.location}</p>
							{#if request.rating !== null && request.reviewCount > 0}
								<p class="muted">★ {request.rating.toFixed(2)} ({request.reviewCount})</p>
							{/if}
						</div>
					</div>
					<div class="block">
						<h4>Free cancellation</h4>
						<p class="muted">
							Your host reviews your request first. Cancel any time before they approve.
						</p>
					</div>
					<div class="block">
						<h4>Dates</h4>
						<p>{formatRange(request.start, request.end)}</p>
					</div>
					<div class="block">
						<h4>Guests</h4>
						<p>{guestsLabel(request.guests)}</p>
					</div>
					<div class="block">
						<h4>Price details</h4>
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
						{:else}
							<p class="muted" role="status">Working out your total…</p>
						{/if}
					</div>
				</section>
			</div>

			<div class="pay">
				{#if phase === 'error' && problem}
					<section class="card problem" role="alert">
						<h3>{problem.title}</h3>
						<p class="muted">{problem.body}</p>
						{#if problem.canRetry}
							<Button
								onclick={() => {
									void begin();
								}}>Try again</Button
							>
						{/if}
					</section>
				{:else}
					<form onsubmit={pay} aria-label="Payment">
						<section class="card">
							<h3>Payment method</h3>
							<div bind:this={mount} class="element" class:ready={paymentReady}></div>
							{#if phase !== 'ready' || !paymentReady}
								<p class="muted" role="status">Loading the card form…</p>
							{/if}
							{#if cardError}
								<p class="error" role="alert">{cardError}</p>
							{/if}
						</section>
						<p class="muted hold">
							We hold {total || 'the total'} on your card now. You are charged only if your host approves.
							If they do not, the hold is released.
						</p>
						<p class="muted terms">
							By selecting the button, I agree to the <a
								href={resolve('/[slug]', { slug: 'terms' })}
								target="_blank">booking terms</a
							>.
						</p>
						<Button type="submit" fullWidth loading={paying} disabled={!paymentReady || !hold}>
							Confirm and pay
						</Button>
					</form>
				{/if}
			</div>
		</div>
	{/if}
</Modal>

<style>
	.checkout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 32px;
		align-items: start;
	}
	.summary {
		order: 2;
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.pay {
		order: 1;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: 24px;
		background: var(--bg-card);
	}
	.card h3 {
		margin: 0;
		font-size: 20px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.bonus {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		margin: 0;
		padding: 14px 16px;
		border-radius: 18px;
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
		font-size: 16px;
	}
	.stay {
		display: flex;
		gap: 14px;
	}
	.stay img {
		width: 96px;
		height: 96px;
		border-radius: 14px;
		object-fit: cover;
	}
	.stay-text h3 {
		margin: 0 0 4px;
	}
	.stay-text p {
		margin: 0;
	}
	.block {
		padding-top: 12px;
		border-top: 1px solid var(--bg-hairline);
	}
	.block h4 {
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
	.hold,
	.terms {
		margin: 14px 2px 0;
	}
	.terms {
		margin-bottom: 16px;
	}
	.terms a {
		color: inherit;
	}
	.element {
		min-height: 0;
		opacity: 0;
	}
	.element.ready {
		opacity: 1;
		transition: opacity var(--bg-card-time) var(--bg-card-ease);
	}
	.error {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
	@media (max-width: 820px) {
		.checkout {
			grid-template-columns: minmax(0, 1fr);
			gap: 20px;
		}
		.summary {
			order: 1;
		}
		.pay {
			order: 2;
		}
	}
</style>
