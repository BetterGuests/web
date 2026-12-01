<script lang="ts">
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Stripe, StripeElements, StripePaymentElement } from '@stripe/stripe-js';
	import { ApiError, apiParsed } from '#lib/api/api.ts';
	import { formatMoney } from '#lib/api/bookings.ts';
	import { readString } from '#lib/api/json.ts';
	import { getStripe } from '#lib/api/stripe.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import { fireworks } from '#lib/brand/components/celebrate.ts';
	import { describeApiError, describeCardError } from '#lib/checkout/errors.ts';
	import { PAYMENT_ELEMENT_OPTIONS } from '#lib/checkout/paymentElement.ts';
	import LiveCardForm from '#lib/components/LiveCardForm.svelte';
	import {
		EMPTY_LIVE_CARD,
		readyToPay,
		type CardConfirm,
		type LiveCardState
	} from '#lib/checkout/liveCard.ts';
	import Segmented from '#lib/brand/components/Segmented.svelte';
	import { brandAppearance } from '#lib/checkout/stripeAppearance.ts';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';

	interface Props {
		bookingId: string;
		totalCents: number;
		currency: string;
		onpaid: () => void;
	}

	let { bookingId, totalCents, currency, onpaid }: Props = $props();

	const CELEBRATION_COLORS = ['#22C55E', '#0071E3', '#15803D', '#C9A24B', '#EADFCB'];

	function parseCheckout(json: unknown) {
		return { clientSecret: readString(json, 'client_secret') };
	}

	let problem = $state('');
	let ready = $state(false);
	let paying = $state(false);
	let cardError = $state('');
	let sent = $state(false);
	let mount = $state<HTMLDivElement>();
	let stripe: Stripe | null = null;
	let elements: StripeElements | null = null;
	let element: StripePaymentElement | null = null;
	let clientSecret = '';
	let payWith = $state('card');
	let confirmCard: CardConfirm | null = null;
	let cardState = $state(EMPTY_LIVE_CARD);
	const PAY_OPTIONS = [
		{ value: 'card', label: 'Card' },
		{ value: 'other', label: 'Other ways to pay' }
	];

	const total = $derived(formatMoney(totalCents, currency));

	function cardFormFailed() {
		problem = 'We could not load the card form. Please try again in a moment.';
	}

	async function start() {
		problem = '';
		cardError = '';
		ready = false;
		element?.destroy();
		element = null;
		try {
			const checkout = await apiParsed(
				'/api/v1/payments/checkout',
				{ method: 'POST', body: { booking_id: bookingId } },
				parseCheckout
			);
			clientSecret = checkout.clientSecret;
			stripe = await getStripe(page.data.stripePublishableKey as string | undefined);
			if (!stripe) {
				cardFormFailed();
				return;
			}
			elements = stripe.elements({ ...checkout, appearance: brandAppearance() });
			element = elements.create('payment', PAYMENT_ELEMENT_OPTIONS);
			element.on('ready', () => (ready = true));
			element.on('change', () => (cardError = ''));
			element.on('loaderror', cardFormFailed);
			await tick();
			if (mount) element.mount(mount);
		} catch (error) {
			const returnTo = `${page.url.pathname}${page.url.search}`;
			if (ageConfirmationPath(error, returnTo)) {
				await goto(resolve(`/confirm-age?next=${encodeURIComponent(returnTo)}`));
				return;
			}
			if (error instanceof ApiError && error.status === 409) {
				onpaid();
			}
			problem = describeApiError(error).body;
		}
	}

	async function pay(event: SubmitEvent) {
		event.preventDefault();
		if (!stripe || !elements || paying) return;
		if (payWith === 'card' && !confirmCard) return;
		paying = true;
		cardError = '';
		try {
			const outcome =
				payWith === 'card' && confirmCard
					? await confirmCard(clientSecret)
					: await stripe.confirmPayment({
							elements,
							confirmParams: { return_url: `${window.location.origin}/book/${bookingId}` },
							redirect: 'if_required'
						});
			if (outcome.error) {
				cardError = describeCardError(outcome.error);
				return;
			}
			sent = ['succeeded', 'processing'].includes(outcome.paymentIntent.status);
			if (outcome.paymentIntent.status === 'succeeded') {
				void fireworks({ shells: 8, palette: CELEBRATION_COLORS });
			}
			onpaid();
		} catch {
			cardError = 'We could not reach your bank. Check your connection and try again.';
		} finally {
			paying = false;
		}
	}

	onMount(() => {
		void start();
		return () => element?.destroy();
	});
</script>

{#if sent}
	<p class="fine" role="status">Payment sent. You do not need to pay again.</p>
{:else if problem}
	<p class="error" role="alert">{problem}</p>
	<Button variant="secondary" fullWidth onclick={start}>Try again</Button>
{:else}
	<form onsubmit={pay} aria-label="Payment">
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
		<div bind:this={mount} class:ready class:hidden={payWith === 'card'}></div>
		{#if !ready && payWith !== 'card'}<Skeleton
				height="200px"
				radius="var(--bg-radius-input)"
			/>{/if}
		<ErrorToast message={cardError} />
		<Button
			type="submit"
			variant="accent"
			fullWidth
			loading={paying}
			disabled={payWith === 'card' ? !readyToPay(cardState) : !ready}
		>
			Pay {total}
		</Button>
		<p class="fine">Cards are handled by Stripe. We never see your card number.</p>
	</form>
{/if}

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	form > div.hidden {
		display: none;
	}
	form > div:not(.ready) {
		height: 0;
		overflow: hidden;
		opacity: 0;
	}
	.error,
	.fine {
		margin: 0;
		font-size: 14px;
		line-height: 1.45;
	}
	.error {
		color: var(--bg-error);
	}
	.fine {
		color: var(--bg-ink-2);
		font-size: 13px;
		text-align: center;
	}
</style>
