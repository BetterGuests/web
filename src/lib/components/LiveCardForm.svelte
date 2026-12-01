<script lang="ts">
	import { onMount } from 'svelte';
	import type {
		PaymentIntentResult,
		Stripe,
		StripeCardCvcElement,
		StripeCardExpiryElement,
		StripeCardNumberElement
	} from '@stripe/stripe-js';
	import { getStripe } from '#lib/api/stripe.ts';
	import {
		EMPTY_LIVE_CARD,
		afterFieldChange,
		brandName,
		expiryText,
		holderText,
		numberGroups,
		numberLook,
		readyToPay,
		type CardConfirm,
		type CardField,
		type LiveCardState
	} from '#lib/checkout/liveCard.ts';

	/**
	 * A card that draws itself as the guest types into Stripe's own card fields.
	 * Number, expiry and CVC are Stripe iframes; this page only hears the brand,
	 * focus and complete/empty from Stripe. `confirm` pays through Stripe.
	 */
	interface Props {
		publishableKey: string | undefined;
		total?: string;
		onstate?: (state: LiveCardState) => void;
		/** Receives the function that pays with this card, once Stripe is ready. */
		onconfirm?: (confirm: CardConfirm) => void;
	}

	let { publishableKey, total = '', onstate, onconfirm }: Props = $props();

	let card = $state<LiveCardState>(EMPTY_LIVE_CARD);
	let problem = $state('');
	let ready = $state(false);
	let numberMount = $state<HTMLDivElement>();
	let expiryMount = $state<HTMLDivElement>();
	let cvcMount = $state<HTMLDivElement>();
	let stripe: Stripe | null = null;
	let numberField: StripeCardNumberElement | null = null;
	let expiryField: StripeCardExpiryElement | null = null;
	let cvcField: StripeCardCvcElement | null = null;

	const flipped = $derived(card.focus === 'cvc');
	const look = $derived(numberLook(card));
	const groups = $derived(numberGroups(card.brand));

	$effect(() => {
		onstate?.(card);
	});

	function focusOn(field: CardField | null) {
		card = { ...card, focus: field };
	}

	async function confirm(clientSecret: string): Promise<PaymentIntentResult> {
		if (!stripe || !numberField) throw new Error('The card form is not ready.');
		return stripe.confirmCardPayment(clientSecret, {
			payment_method: { card: numberField, billing_details: { name: card.name.trim() } }
		});
	}

	onMount(() => {
		const run = { cancelled: false };
		void (async () => {
			stripe = await getStripe(publishableKey);
			if (run.cancelled) return;
			if (!stripe) {
				problem =
					'Add a Stripe test key (pk_test_…) as STRIPE_PUBLISHABLE_KEY to type a card here.';
				return;
			}
			const style = {
				base: {
					fontSize: '16px',
					color: '#1f1b16',
					fontFamily: 'Geist, system-ui, sans-serif',
					'::placeholder': { color: '#968d80' }
				},
				invalid: { color: '#9b3f2a' }
			};
			const elements = stripe.elements();
			numberField = elements.create('cardNumber', { style, showIcon: false });
			expiryField = elements.create('cardExpiry', { style });
			cvcField = elements.create('cardCvc', { style, placeholder: 'CVC' });
			numberField.on('change', (change) => {
				card = afterFieldChange(card, 'number', change);
			});
			expiryField.on('change', (change) => {
				card = afterFieldChange(card, 'expiry', change);
			});
			cvcField.on('change', (change) => {
				card = afterFieldChange(card, 'cvc', change);
			});
			numberField.on('focus', () => {
				focusOn('number');
			});
			expiryField.on('focus', () => {
				focusOn('expiry');
			});
			cvcField.on('focus', () => {
				focusOn('cvc');
			});
			numberField.on('blur', () => {
				focusOn(null);
			});
			expiryField.on('blur', () => {
				focusOn(null);
			});
			cvcField.on('blur', () => {
				focusOn(null);
			});
			numberField.on('ready', () => {
				ready = true;
				onconfirm?.(confirm);
			});
			if (numberMount) numberField.mount(numberMount);
			if (expiryMount) expiryField.mount(expiryMount);
			if (cvcMount) cvcField.mount(cvcMount);
		})();
		return () => {
			run.cancelled = true;
			numberField?.destroy();
			expiryField?.destroy();
			cvcField?.destroy();
		};
	});
</script>

<div class="live-card">
	<div class="scene">
		<div class="card" class:flipped>
			<section class="face front" aria-hidden="true">
				<span class="spot" data-focus={card.focus}></span>
				<div class="head">
					<span>Better Guests</span>
					<span class="brand" class:shown={!!brandName(card.brand)}>{brandName(card.brand)}</span>
				</div>
				<span class="chip"></span>
				<div class="number" data-look={look}>
					{#each groups as size, group (group)}
						<span class="group">
							{#each { length: size }, index (index)}
								<span class="digit" style:--i={group * 4 + index}>
									<span>#</span>
									<span>•</span>
								</span>
							{/each}
						</span>
					{/each}
				</div>
				<div class="foot">
					<div>
						<span class="label">Card holder</span>
						<span class="value">{holderText(card)}</span>
					</div>
					<div class="right">
						<span class="label">Expires</span>
						<span class="value">{expiryText(card)}</span>
					</div>
				</div>
			</section>
			<section class="face back" aria-hidden="true">
				<div class="stripe-band"></div>
				<div class="cvc">
					<span class="label">CVC</span>
					<span class="cvc-box">{card.cvc.empty ? '' : card.cvc.complete ? '•••' : '•'}</span>
				</div>
				{#if total}<p class="total">{total}</p>{/if}
			</section>
		</div>
	</div>

	<div class="fields">
		{#if problem}<p class="problem" role="alert">{problem}</p>{/if}
		<div class="field" class:active={card.focus === 'number'}>
			<span>Card number</span>
			<div bind:this={numberMount} class="stripe-field"></div>
		</div>
		<label class="field" class:active={card.focus === 'name'}>
			<span>Name on card</span>
			<input
				type="text"
				autocomplete="cc-name"
				placeholder="Jane Doe"
				value={card.name}
				oninput={(event) => {
					card = { ...card, name: event.currentTarget.value };
				}}
				onfocus={() => {
					focusOn('name');
				}}
				onblur={() => {
					focusOn(null);
				}}
			/>
		</label>
		<div class="pair">
			<div class="field" class:active={card.focus === 'expiry'}>
				<span>Expiry</span>
				<div bind:this={expiryMount} class="stripe-field"></div>
			</div>
			<div class="field" class:active={card.focus === 'cvc'}>
				<span>CVC</span>
				<div bind:this={cvcMount} class="stripe-field"></div>
			</div>
		</div>
		<p class="fine">
			{#if ready && readyToPay(card)}Card ready.{/if}
			Card details go straight to Stripe. Better Guests never sees your card number.
		</p>
	</div>
</div>

<style>
	.live-card {
		display: grid;
		gap: 20px;
		max-width: 440px;
	}
	.scene {
		perspective: 1000px;
	}
	.card {
		position: relative;
		width: 100%;
		aspect-ratio: 1.6;
		transform-style: preserve-3d;
		transition: transform 600ms ease-out;
	}
	.card.flipped {
		transform: rotateY(180deg);
	}
	.face {
		position: absolute;
		inset: 0;
		box-sizing: border-box;
		overflow: hidden;
		border-radius: 18px;
		padding: 22px 26px;
		background:
			radial-gradient(120% 80% at 20% 0%, rgba(255, 255, 255, 0.1), transparent 55%),
			repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.025) 0 1px, transparent 1px 3px),
			linear-gradient(145deg, #2a2a2c 0%, #0c0c0d 55%, #18181a 100%);
		box-shadow:
			inset 0 0 0 1px rgba(255, 255, 255, 0.08),
			0 30px 50px -20px rgba(0, 0, 0, 0.7);
		color: #d4d4d6;
		text-shadow:
			0 1px 0 rgba(0, 0, 0, 0.9),
			0 -1px 0 rgba(255, 255, 255, 0.18);
		backface-visibility: hidden;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}
	.chip {
		position: absolute;
		top: 34%;
		left: 26px;
		z-index: 1;
		width: 44px;
		height: 32px;
		border-radius: 6px;
		background:
			linear-gradient(90deg, transparent 45%, rgba(0, 0, 0, 0.25) 45% 55%, transparent 55%),
			linear-gradient(
				0deg,
				transparent 30%,
				rgba(0, 0, 0, 0.2) 30% 34%,
				transparent 34% 66%,
				rgba(0, 0, 0, 0.2) 66% 70%,
				transparent 70%
			),
			linear-gradient(135deg, #b9b9bd, #6e6e73);
		box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25);
	}
	.number {
		margin-top: 44px;
	}
	.back {
		transform: rotateY(180deg);
		padding: 22px 0 0;
		justify-content: flex-start;
	}
	.head,
	.number,
	.foot,
	.stripe-band,
	.cvc,
	.total {
		position: relative;
		z-index: 1;
	}
	.head {
		display: flex;
		justify-content: space-between;
		font-size: 14px;
		font-weight: 600;
	}
	.brand {
		font-weight: 700;
		letter-spacing: 0.5px;
		opacity: 0;
		transform: translateY(-6px);
		transition:
			opacity 200ms ease-out,
			transform 200ms ease-out;
	}
	.brand.shown {
		opacity: 1;
		transform: none;
	}
	.number {
		display: flex;
		gap: 12px;
		height: 30px;
		overflow: hidden;
		font-size: 22px;
	}
	.group {
		display: flex;
	}
	.digit {
		display: flex;
		flex-direction: column;
		width: 0.62em;
		line-height: 30px;
		text-align: center;
		transition: transform 180ms ease-out;
		transition-delay: calc(var(--i) * 15ms);
	}
	.number[data-look='typing'] .digit,
	.number[data-look='done'] .digit {
		transform: translateY(-30px);
	}
	.number[data-look='done'] {
		color: #ffffff;
	}
	.foot {
		display: flex;
		justify-content: space-between;
		align-items: end;
		gap: 12px;
	}
	.foot div {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.right {
		text-align: right;
	}
	.label {
		font-size: 11px;
		font-weight: 600;
		opacity: 0.7;
		text-transform: uppercase;
	}
	.value {
		overflow: hidden;
		font-size: 15px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.spot {
		position: absolute;
		z-index: 2;
		border: 1px solid rgba(255, 255, 255, 0.9);
		border-radius: 10px;
		box-shadow: 0 0 6px rgba(255, 255, 255, 0.6);
		opacity: 0;
		transition: all 250ms ease-out;
		pointer-events: none;
	}
	.spot[data-focus='number'] {
		opacity: 1;
		left: 16px;
		right: 16px;
		top: 40%;
		height: 44px;
	}
	.spot[data-focus='name'] {
		opacity: 1;
		left: 16px;
		width: 58%;
		bottom: 14px;
		height: 50px;
	}
	.spot[data-focus='expiry'] {
		opacity: 1;
		right: 16px;
		width: 26%;
		bottom: 14px;
		height: 50px;
	}
	.stripe-band {
		height: 40px;
		background: #6b7280;
	}
	.cvc {
		display: flex;
		flex-direction: column;
		align-items: end;
		gap: 6px;
		margin-top: 20px;
		padding: 0 26px;
	}
	.cvc-box {
		box-sizing: border-box;
		width: 100%;
		height: 40px;
		padding: 0 12px;
		border-radius: 10px;
		background: #fff;
		color: #111;
		font-size: 22px;
		line-height: 40px;
		text-align: right;
	}
	.total {
		margin: 16px 26px 0;
		font-size: 14px;
		opacity: 0.8;
	}
	.fields {
		display: grid;
		gap: 12px;
	}
	.field {
		display: grid;
		gap: 6px;
		font-size: 13px;
		font-weight: 500;
		color: var(--bg-ink-2);
	}
	.stripe-field,
	.field input {
		box-sizing: border-box;
		height: 52px;
		padding: 16px;
		border: 1px solid var(--bg-hairline-strong, #c9c0b2);
		border-radius: var(--bg-radius-input, 16px);
		background: var(--bg-card);
		font: inherit;
		font-size: 16px;
		color: var(--bg-ink);
		transition: border-color 160ms ease-out;
	}
	.field input {
		width: 100%;
		outline: none;
	}
	.field.active .stripe-field,
	.field.active input {
		border-color: var(--bg-ink);
	}
	.pair {
		display: grid;
		grid-template-columns: 2fr 1fr;
		gap: 12px;
	}
	.problem {
		margin: 0;
		color: var(--bg-error);
		font-size: 14px;
	}
	.fine {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	@media (prefers-reduced-motion: reduce) {
		.card,
		.digit,
		.brand,
		.spot {
			transition: none;
		}
	}
</style>
