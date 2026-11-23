<script>
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { api, isSignedIn } from '#lib/api.js';
	import { requestSignIn } from '#lib/authOverlay.svelte.js';
	import { ageConfirmationPath } from '#lib/compliance.js';
	import { getStripe } from '#lib/stripe.js';
	import { BUNDLE_AMOUNT, formatMoney } from '#lib/cashback.js';
	import { Button, Row } from '#lib/brand/index.js';
	import Shell from '../Shell.svelte';
	import { describeApiError, describeCardError, formatCents } from '../messages.js';

	let { data } = $props();

	const bookingId = $derived(page.params.bookingId);

	/** @type {'loading' | 'auth' | 'ready' | 'error'} */
	let phase = $state('loading');
	/** @type {{ title: string, body: string, canRetry: boolean } | null} */
	let problem = $state(null);
	/**
	 * @typedef {{ payment_intent_id: string, client_secret: string, amount_cents: number, currency: string }} Checkout
	 */
	let checkout = $state(/** @type {Checkout | null} */ (null));
	let paying = $state(false);
	let cardError = $state('');
	let paymentReady = $state(false);

	/** @type {HTMLDivElement | undefined} */
	let mount = $state();
	/** @type {import('@stripe/stripe-js').Stripe | null} */
	let stripe = null;
	/** @type {import('@stripe/stripe-js').StripeElements | null} */
	let elements = null;
	/** @type {import('@stripe/stripe-js').StripePaymentElement | null} */
	let paymentElement = null;

	const total = $derived(checkout ? formatCents(checkout.amount_cents, checkout.currency) : '');

	function stripeAppearance() {
		const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		return /** @type {const} */ ({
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
		});
	}

	async function start() {
		phase = 'loading';
		problem = null;
		cardError = '';
		paymentReady = false;
		paymentElement?.destroy();
		paymentElement = null;

		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}

		try {
			checkout = await api('/api/v1/payments/checkout', {
				method: 'POST',
				body: { booking_id: bookingId }
			});
		} catch (error) {
			const confirmPath = ageConfirmationPath(error, page.url.pathname);
			if (confirmPath) {
				await goto(confirmPath, { replaceState: true });
				return;
			}
			problem = describeApiError(error);
			phase = 'error';
			return;
		}

		stripe = await getStripe(data.stripePublishableKey);
		if (!stripe || !checkout) {
			showCardFormProblem();
			return;
		}

		phase = 'ready';
		try {
			elements = stripe.elements({
				clientSecret: checkout.client_secret,
				appearance: stripeAppearance()
			});
			paymentElement = elements.create('payment', { layout: 'tabs' });
			paymentElement.on('ready', () => (paymentReady = true));
			paymentElement.on('change', () => (cardError = ''));
			paymentElement.on('loaderror', showCardFormProblem);
			await tick();
			if (mount) paymentElement.mount(mount);
		} catch {
			showCardFormProblem();
		}
	}

	function showCardFormProblem() {
		problem = {
			title: 'Payments are not ready.',
			body: 'We could not load the card form. Please try again in a moment.',
			canRetry: true
		};
		phase = 'error';
	}

	/** @param {SubmitEvent} event */
	async function pay(event) {
		event.preventDefault();
		if (!stripe || !elements || paying) return;
		paying = true;
		cardError = '';

		const result = await stripe.confirmPayment({
			elements,
			confirmParams: { return_url: `${window.location.origin}/book/${bookingId}/done` }
		});

		if (result.error) {
			cardError = describeCardError(result.error);
		}
		paying = false;
	}

	onMount(() => {
		start();
		return () => paymentElement?.destroy();
	});
</script>

<svelte:head>
	<title>Pay for your stay · BetterGuests</title>
</svelte:head>

<Shell backHref="/trips">
	{#if phase === 'loading'}
		<h1 class="serif">Getting your <em>total…</em></h1>
		<p class="lede" role="status">This takes a moment.</p>
	{:else if phase === 'auth'}
		<h1 class="serif">Log in to <em>pay.</em></h1>
		<p class="lede">You need to be logged in to see your total.</p>
		<Button fullWidth onclick={start}>Log in or sign up</Button>
	{:else if phase === 'error' && problem}
		<h1 class="serif">{problem.title}</h1>
		<p class="lede" role="alert">{problem.body}</p>
		<div class="actions">
			{#if problem.canRetry}
				<Button fullWidth onclick={start}>Try again</Button>
			{/if}
			<Button
				variant={problem.canRetry ? 'ghost' : 'primary'}
				fullWidth={!problem.canRetry}
				href="/trips">Go to my trips</Button
			>
		</div>
	{:else if checkout}
		<h1 class="serif">Pay for <em>your stay.</em></h1>

		<section class="card rows" aria-label="Your total">
			<Row label="Total today" value={total} tone="serif" divider={false} />
		</section>

		<aside class="card nudge" aria-label="Earn money back">
			<p class="nudge-title">
				Earn back up to <b>{formatMoney(BUNDLE_AMOUNT)}</b> on every bundle.
			</p>
			<p class="meta">
				Do a few small tasks before you leave. Snap a photo of each. Get money back. It is optional.
			</p>
			<Button variant="ghost" size="sm" href="/verify">Verify to earn it</Button>
		</aside>

		<form class="card pay" onsubmit={pay} aria-label="Payment">
			<div bind:this={mount} class="element" class:ready={paymentReady}></div>
			{#if !paymentReady}
				<p class="meta" role="status">Loading the card form…</p>
			{/if}
			{#if cardError}
				<p class="error" role="alert">{cardError}</p>
			{/if}
			<Button type="submit" fullWidth loading={paying} disabled={!paymentReady}>
				{paying ? 'Paying' : `Pay ${total}`}
			</Button>
			<p class="meta fine">Cards are handled by Stripe. We never see your card number.</p>
		</form>
	{/if}
</Shell>

<style>
	.serif {
		margin: 4px 0 8px;
		font-family: var(--bg-serif);
		font-size: 36px;
		font-weight: 400;
		line-height: 1;
		letter-spacing: -0.03em;
	}
	em {
		color: var(--bg-accent);
		font-style: italic;
	}
	.lede {
		margin: 0 0 12px;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.45;
	}
	.fine {
		text-align: center;
	}
	.card {
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.rows {
		padding: 0 16px;
	}
	.nudge {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 16px;
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
	}
	.nudge .meta {
		color: inherit;
	}
	.nudge-title {
		margin: 0;
		font-size: 16px;
	}
	.pay {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 16px;
		margin-bottom: 24px;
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
		line-height: 1.4;
	}
	.actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
	}
</style>
