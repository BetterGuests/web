<script lang="ts">
	import type { CheckoutQuote } from '#lib/api/checkoutQuote.ts';
	import { Divider } from '#lib/brand/index.ts';
	import { shownCheckoutQuote } from '#lib/stays/checkoutLines.ts';

	interface Props {
		quote: CheckoutQuote;
		nights: number;
	}

	const MOST_NIGHTS_OPEN = 7;

	let { quote, nights }: Props = $props();

	const shown = $derived(shownCheckoutQuote(quote, nights));
</script>

<div class="price">
	<ul class="lines" aria-label="Price details">
		{#each shown.lines as line (line.key)}
			<li>
				<div class="line" class:discount={line.kind === 'discount'}>
					<span>{line.label}</span>
					<span class="amount">{line.amount}</span>
				</div>
				{#if line.kind === 'stay' && shown.nights.length}
					<details open={shown.nights.length <= MOST_NIGHTS_OPEN}>
						<summary>Price for each night</summary>
						<ul class="nights">
							{#each shown.nights as night (night.date)}
								<li class="line">
									<span>{night.label}</span>
									<span class="amount">{night.amount}</span>
								</li>
							{/each}
						</ul>
					</details>
				{/if}
			</li>
		{/each}
	</ul>
	<Divider />
	<p class="line total">
		<span>{quote.estimate ? 'Nights only' : shown.totalLabel}</span>
		<span class="amount">{shown.total}</span>
	</p>
</div>

<style>
	.price,
	.lines {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.line {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		margin: 0;
	}
	.amount {
		flex: 0 0 auto;
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
	.discount .amount {
		color: var(--bg-verified-ink);
	}
	.total {
		font-weight: 600;
	}
	details {
		margin-top: 8px;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	summary {
		cursor: pointer;
	}
	.nights {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-top: 8px;
	}
	summary:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.price {
			animation: bg-fade-in var(--bg-hover-time) var(--bg-hover-ease) both;
		}
	}
</style>
