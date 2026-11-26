<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Button } from '#lib/brand/index.ts';
	import type { SavedCard } from '#lib/billing/cards.ts';
	import { RESULT_COPY, type PaymentResult } from '#lib/checkout/paymentResult.ts';
	import PaymentStatus from '#lib/components/PaymentStatus.svelte';

	const PROCESSING_MS = 2000;
	const results = Object.keys(RESULT_COPY) as PaymentResult[];

	const SAMPLE_CARD: SavedCard = {
		id: 'pm_sample',
		brand: 'visa',
		last4: '4242',
		expMonth: 12,
		expYear: 2030,
		funding: 'credit',
		wallet: '',
		billing: {
			name: 'Sample Guest',
			line1: '',
			line2: '',
			city: '',
			state: '',
			postalCode: '',
			country: ''
		},
		bankName: 'Sample Bank',
		color: 'plum'
	};

	let result = $state<PaymentResult | null>(null);
	let card = $state<SavedCard | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;

	function show(next: PaymentResult) {
		clearTimeout(timer);
		result = next;
	}

	function runThrough(final: PaymentResult, withCard: SavedCard | null = null) {
		card = withCard;
		show('processing');
		timer = setTimeout(() => {
			result = final;
		}, PROCESSING_MS);
	}

	function close() {
		clearTimeout(timer);
		result = null;
		card = null;
	}

	function closeOnEscape(event: KeyboardEvent) {
		if (event.key === 'Escape') close();
	}

	onDestroy(() => {
		clearTimeout(timer);
	});
</script>

<svelte:head>
	<title>Payment screens · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<svelte:window onkeydown={closeOnEscape} />

<main>
	<h1>Payment screens</h1>
	<p>Test page. Nothing is charged. Press Escape to close a screen.</p>

	<h2>Processing, then a result</h2>
	<div class="buttons">
		{#each results.filter((item) => item !== 'processing') as item (item)}
			<Button
				size="md"
				onclick={() => {
					runThrough(item);
				}}>{RESULT_COPY[item].title}</Button
			>
		{/each}
	</div>

	<h2>Paid with a saved card</h2>
	<div class="buttons">
		{#each ['success', 'declined'] as const as item (item)}
			<Button
				size="md"
				onclick={() => {
					runThrough(item, SAMPLE_CARD);
				}}>{RESULT_COPY[item].title}</Button
			>
		{/each}
	</div>

	<h2>Hold one screen open</h2>
	<div class="buttons">
		{#each results as item (item)}
			<Button
				size="md"
				variant="secondary"
				onclick={() => {
					show(item);
				}}>{RESULT_COPY[item].title}</Button
			>
		{/each}
	</div>
</main>

<PaymentStatus {result} {card} onprimary={close} onsecondary={close} />

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
	}
	main {
		box-sizing: border-box;
		max-width: 720px;
		margin: 0 auto;
		padding: 40px var(--bg-page-x);
	}
	h1 {
		margin: 0 0 8px;
		font-weight: 500;
		letter-spacing: -0.04em;
	}
	h2 {
		margin: 32px 0 12px;
		font-size: 18px;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
</style>
