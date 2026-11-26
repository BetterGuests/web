<script lang="ts">
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { getBooking } from '#lib/api/bookings.ts';
	import { getStripe } from '#lib/api/stripe.ts';
	import { bookingStep } from '#lib/checkout/bookingStep.ts';
	import { Button } from '#lib/brand/index.ts';
	import Shell from '../../Shell.svelte';
	import { describeCardError, formatCents } from '#lib/checkout/errors.ts';

	type Outcome = 'checking' | 'succeeded' | 'processing' | 'failed' | 'unknown';

	let { data }: PageProps = $props();

	const bookingId = $derived(page.params.bookingId ?? '');

	let outcome = $state<Outcome>('checking');
	let reason = $state('');
	let paid = $state('');

	function outcomeFor(status: string): Outcome {
		if (status === 'succeeded') return 'succeeded';
		if (status === 'processing') return 'processing';
		if (status === 'requires_payment_method' || status === 'canceled' || status === 'failed') {
			return 'failed';
		}
		return 'unknown';
	}

	async function loadFromBooking() {
		try {
			const booking = await getBooking(bookingId);
			if (bookingStep(booking) !== 'trip' || booking.status === 'cancelled') {
				await goto(resolve('/book/[bookingId]', { bookingId }), { replace: true });
				return;
			}
			paid = formatCents(booking.totalCents, booking.currency);
			outcome = 'succeeded';
		} catch {
			outcome = 'unknown';
		}
	}

	async function load() {
		const params = page.url.searchParams;
		const secret = params.get('payment_intent_client_secret');
		const redirectStatus = params.get('redirect_status');
		if (!secret && !redirectStatus) {
			await loadFromBooking();
			return;
		}

		const stripe = secret ? await getStripe(data.stripePublishableKey) : null;
		if (stripe && secret) {
			const { paymentIntent, error } = await stripe.retrievePaymentIntent(secret);
			if (paymentIntent) {
				outcome = outcomeFor(paymentIntent.status);
				paid = formatCents(paymentIntent.amount, paymentIntent.currency);
				if (outcome === 'failed' && paymentIntent.last_payment_error) {
					reason = describeCardError(paymentIntent.last_payment_error);
				}
				return;
			}
			reason = describeCardError(error);
		}

		outcome = redirectStatus ? outcomeFor(redirectStatus) : 'unknown';
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>
		{outcome === 'succeeded'
			? 'You are booked'
			: outcome === 'processing'
				? 'Payment processing'
				: outcome === 'failed'
					? 'Payment failed'
					: 'Your payment'} · BetterGuests
	</title>
</svelte:head>

<Shell backHref="/trips">
	{#if outcome === 'checking'}
		<picture class="terminal">
			<source srcset="/payment/processing-still.png" media="(prefers-reduced-motion: reduce)" />
			<img src="/payment/processing.webp" alt="" width="144" height="144" />
		</picture>
		<h1 class="serif">Checking your <em>payment…</em></h1>
		<p class="lede" role="status">This takes a moment.</p>
	{:else if outcome === 'succeeded'}
		<picture class="terminal">
			<source srcset="/payment/approved-still.png" media="(prefers-reduced-motion: reduce)" />
			<img src="/payment/approved.webp" alt="" width="144" height="144" />
		</picture>
		<h1 class="serif" role="status">You are <em>booked.</em></h1>
		<p class="lede">
			{paid ? `We took ${paid}.` : 'Your payment went through.'}
		</p>
		<aside class="card nudge">
			<p class="nudge-title">Want money back?</p>
			<p class="meta">Verify your ID. Then you can earn cash back on your stay.</p>
			<Button variant="ghost" size="sm" href="/verify">Verify to earn it</Button>
		</aside>
		<div class="actions">
			<Button fullWidth href="/trips">See my trips</Button>
		</div>
	{:else if outcome === 'processing'}
		<h1 class="serif" role="status">Still <em>working on it.</em></h1>
		<p class="lede">
			Your bank is still checking this payment. It can take a few minutes. You do not need to pay
			again. We will email you when it is done.
		</p>
		<div class="actions">
			<Button fullWidth href="/trips">See my trips</Button>
		</div>
	{:else if outcome === 'failed'}
		<picture class="terminal">
			<source srcset="/payment/failed-still.png" media="(prefers-reduced-motion: reduce)" />
			<img src="/payment/failed.webp" alt="" width="144" height="144" />
		</picture>
		<h1 class="serif" role="alert">That did not <em>go through.</em></h1>
		<p class="lede">
			{reason || 'Your card was not charged. Try again, or use a different card.'}
		</p>
		<div class="actions">
			<Button fullWidth href="/book/{bookingId}">Try again</Button>
			<Button variant="ghost" size="sm" href="/trips">Go to my trips</Button>
		</div>
	{:else}
		<h1 class="serif">We cannot tell <em>yet.</em></h1>
		<p class="lede">
			We could not read the result of your payment. Check your trips. If you were charged, your
			booking will show there.
		</p>
		<div class="actions">
			<Button fullWidth href="/trips">See my trips</Button>
			<Button variant="ghost" size="sm" href="/book/{bookingId}">Pay again</Button>
		</div>
	{/if}
</Shell>

<style>
	.serif {
		margin: 4px 0 8px;
		font-family: var(--bg-sans);
		font-size: clamp(36px, 11vw, 44px);
		font-weight: 500;
		line-height: 1;
		letter-spacing: -0.06em;
	}
	em {
		color: var(--bg-accent);
		font-style: italic;
	}
	.terminal {
		display: block;
		width: 144px;
		height: 144px;
		margin-top: 24px;
	}
	.terminal img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	.lede {
		margin: 0 0 12px;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.meta {
		margin: 0;
		font-size: 13px;
		line-height: 1.45;
	}
	.card {
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.nudge {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 16px;
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
	}
	.nudge-title {
		margin: 0;
		font-size: 16px;
	}
	.actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		margin-top: 8px;
	}
</style>
