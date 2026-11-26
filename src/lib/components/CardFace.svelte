<script lang="ts">
	import {
		brandKey,
		brandName,
		cardTitle,
		expiryLabel,
		fundingName,
		isExpired,
		type SavedCard
	} from '#lib/billing/cards.ts';
	import { cardColor } from '#lib/billing/cardStyle.ts';

	interface Props {
		card: SavedCard;
		now?: Date;
	}

	let { card, now = new Date() }: Props = $props();

	let artBroken = $state(false);

	const art = $derived(card.artUrl && !artBroken ? card.artUrl : '');
	const color = $derived(cardColor(card.color ?? ''));
</script>

<span class="face {brandKey(card.brand)}" style:--from={color?.from} style:--to={color?.to}>
	{#if art}
		<img
			class="art"
			src={art}
			alt=""
			onerror={() => {
				artBroken = true;
			}}
		/>
		<span class="art-number">•••• {card.last4}</span>
	{:else}
		<span class="top">
			<span class="brand">{cardTitle(card)}</span>
			<span class="funding">
				{isExpired(card, now) ? 'Expired' : fundingName(card.funding)}
			</span>
		</span>
		<span class="chip" aria-hidden="true"></span>
		<span class="number">•••• •••• •••• {card.last4}</span>
		<span class="bottom">
			<span class="holder-name">{card.billing.name}</span>
			<span class="expiry">
				{#if card.bankName}<span class="network">{brandName(card.brand)}</span>{/if}
				{expiryLabel(card)}
			</span>
		</span>
	{/if}
</span>

<style>
	.face {
		--from: #4a4a4f;
		--to: #17171a;
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		padding: 16px 20px 18px;
		overflow: hidden;
		border-radius: 16px;
		background: linear-gradient(135deg, var(--from), var(--to));
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.38),
			inset 0 -1px 0 rgba(0, 0, 0, 0.4);
		color: #ffffff;
		text-align: left;
	}
	.face::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		box-shadow: inherit;
		background: radial-gradient(
			90% 120% at var(--glare-x, 18%) var(--glare-y, 0%),
			rgba(255, 255, 255, 0.28),
			rgba(255, 255, 255, 0) 55%
		);
		pointer-events: none;
	}
	.art {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.art-number {
		position: absolute;
		bottom: 14px;
		left: 18px;
		padding: 2px 8px;
		border-radius: var(--bg-radius-pill);
		background: rgba(0, 0, 0, 0.5);
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	.visa {
		--from: #2a49b8;
		--to: #0d1a52;
	}
	.mastercard {
		--from: #3a3a3f;
		--to: #0c0c0e;
	}
	.amex {
		--from: #2f8fc4;
		--to: #14507c;
	}
	.discover {
		--from: #5b5f66;
		--to: #23262b;
	}
	.diners {
		--from: #3d6f8e;
		--to: #172f40;
	}
	.jcb {
		--from: #1f7a5a;
		--to: #0b3527;
	}
	.unionpay {
		--from: #a8323c;
		--to: #4a1017;
	}
	.link {
		--from: #12805a;
		--to: #06432f;
	}
	.top,
	.bottom {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
	}
	.expiry {
		display: flex;
		gap: 12px;
		white-space: nowrap;
	}
	.network {
		font-weight: 600;
	}
	.brand {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 19px;
		font-weight: 600;
		letter-spacing: -0.03em;
	}
	.funding {
		font-size: 13px;
		opacity: 0.85;
	}
	.chip {
		width: 42px;
		height: 31px;
		border-radius: 7px;
		background:
			linear-gradient(
				90deg,
				transparent 32%,
				rgba(90, 60, 10, 0.45) 32% 34%,
				transparent 34% 66%,
				rgba(90, 60, 10, 0.45) 66% 68%,
				transparent 68%
			),
			linear-gradient(0deg, transparent 48%, rgba(90, 60, 10, 0.45) 48% 52%, transparent 52%),
			linear-gradient(135deg, #f6dd98, #b98f3e);
		box-shadow: inset 0 0 0 1px rgba(90, 60, 10, 0.35);
	}
	.number {
		font-size: clamp(16px, 5.6cqw, 21px);
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.06em;
		white-space: nowrap;
		text-shadow: 0 1px 1px rgba(0, 0, 0, 0.45);
	}
	.bottom {
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	.holder-name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
