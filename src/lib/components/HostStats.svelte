<script lang="ts">
	import { formatMoney } from '#lib/api/bookings.ts';

	export interface Stat {
		label: string;
		value: string;
	}

	interface Props {
		revenueCents: number;
		currency: string;
		stats: readonly Stat[];
	}

	let { revenueCents, currency, stats }: Props = $props();
</script>

<section class="stats" aria-label="Hosting totals">
	<div class="revenue widget">
		<p class="label">Total revenue</p>
		<p class="total">{formatMoney(revenueCents, currency)}</p>
	</div>
	<dl class="grid">
		{#each stats as stat (stat.label)}
			<div class="widget">
				<dt class="label">{stat.label}</dt>
				<dd class="value">{stat.value}</dd>
			</div>
		{/each}
	</dl>
</section>

<style>
	.stats {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.widget {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
		padding: 16px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		gap: 12px;
		margin: 0;
	}
	p {
		margin: 0;
	}
	.label {
		color: var(--bg-ink-2);
		font-size: 13px;
		line-height: 1.3;
	}
	.total {
		overflow-wrap: anywhere;
		font-size: clamp(34px, 6vw, 48px);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.03em;
		line-height: 1.05;
	}
	.value {
		margin: 0;
		overflow-wrap: anywhere;
		font-size: 24px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}
</style>
