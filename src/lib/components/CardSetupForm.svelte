<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Stripe, StripeElements, StripePaymentElement } from '@stripe/stripe-js';
	import { failureOf } from '#lib/api/api.ts';
	import { finishCardSetup, startCardSetup, type HostBilling } from '#lib/api/hostBilling.ts';
	import { brandAppearance } from '#lib/billing/appearance.ts';
	import { needsNewCard } from '#lib/billing/card.ts';
	import { getStripe } from '#lib/billing/stripe.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import { ageConfirmationPath } from '#lib/content/ageConfirmation.ts';
	import { outsideTopLayer } from '#lib/ui/leaveTopLayer.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	interface Props {
		label?: string;
		makeDefault?: boolean;
		onsaved: (billing: HostBilling) => void;
	}

	let { label = 'Save card', makeDefault = true, onsaved }: Props = $props();

	let ready = $state(false);
	let saving = $state(false);
	let failed = $state(false);
	let mount = $state<HTMLDivElement>();
	let stripe: Stripe | null = null;
	let elements: StripeElements | null = null;
	let element: StripePaymentElement | null = null;

	async function start() {
		failed = false;
		ready = false;
		element?.destroy();
		element = null;
		try {
			const clientSecret = await startCardSetup();
			stripe = await getStripe(page.data.stripePublishableKey as string | undefined);
			if (!stripe) {
				failed = true;
				return;
			}
			elements = stripe.elements({ clientSecret, appearance: brandAppearance() });
			element = elements.create('payment', { wallets: { applePay: 'never', googlePay: 'never' } });
			element.on('ready', () => (ready = true));
			element.on('loaderror', () => (failed = true));
			await tick();
			if (mount) element.mount(mount);
		} catch (error) {
			const agePath = ageConfirmationPath(error, page.url.pathname);
			if (agePath) {
				await goto(resolve(agePath));
				return;
			}
			const { message } = failureOf(error);
			showToast(
				message || 'The card form didn’t load. Check your connection, then reopen this page.'
			);
			failed = true;
		}
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (!stripe || !elements || saving) return;
		const form = { stripe, elements };
		saving = true;
		let confirmed = false;
		try {
			const outcome = await outsideTopLayer(mount, () =>
				form.stripe.confirmSetup({
					elements: form.elements,
					confirmParams: { return_url: window.location.href },
					redirect: 'if_required'
				})
			);
			if (outcome.error) {
				showToast(outcome.error.message ?? 'We could not save that card.');
				return;
			}
			confirmed = true;
			const billing = await finishCardSetup(outcome.setupIntent.id, makeDefault);
			if (needsNewCard(billing)) {
				showToast('That card did not go through. Enter it again or use another card.');
				await start();
				return;
			}
			onsaved(billing);
		} catch (error) {
			showToast(
				failureOf(error).message ||
					'We couldn’t save that card. Check the number and expiry, or use another card.'
			);
			if (confirmed) await start();
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void start();
		return () => element?.destroy();
	});
</script>

{#if failed}
	<RetryCard message="The card form did not load." busy={false} onretry={start} />
{:else}
	<form onsubmit={save} aria-label="Card">
		<div bind:this={mount} class:ready></div>
		{#if !ready}<Skeleton height="160px" radius="var(--bg-radius-input)" />{/if}
		<Button type="submit" fullWidth loading={saving} disabled={!ready}>{label}</Button>
	</form>
{/if}

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	div:not(.ready) {
		height: 0;
		overflow: hidden;
		opacity: 0;
	}
</style>
