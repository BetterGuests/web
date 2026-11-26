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
	import { pocketStitchPath } from '#lib/billing/stitch.ts';

	interface Props {
		cards: SavedCard[];
		selectedId: string;
		onselect: (id: string) => void;
	}

	const MAX_TILT_DEGREES = 9;
	const NOW = new Date();
	const NOTCH_HALF_WIDTH_SHARE = 0.28;
	const NOTCH_DEPTH = 40;

	let { cards, selectedId, onselect }: Props = $props();

	let brokenArt = $state<string[]>([]);
	let pocketWidth = $state(0);
	let pocketHeight = $state(0);

	const thread = $derived(
		pocketStitchPath({
			width: pocketWidth,
			height: pocketHeight,
			notchHalfWidth: pocketWidth * NOTCH_HALF_WIDTH_SHARE,
			notchDepth: NOTCH_DEPTH
		})
	);
	const stowed = $derived(cards.filter((card) => card.id !== selectedId));

	function slotOf(card: SavedCard): number {
		return stowed.findIndex((other) => other.id === card.id);
	}

	function tilt(event: PointerEvent & { currentTarget: HTMLButtonElement }) {
		if (event.pointerType !== 'mouse') return;
		const face = event.currentTarget;
		const box = face.getBoundingClientRect();
		const across = (event.clientX - box.left) / box.width;
		const down = (event.clientY - box.top) / box.height;
		face.style.setProperty('--tilt-x', `${(0.5 - down) * MAX_TILT_DEGREES * 2}deg`);
		face.style.setProperty('--tilt-y', `${(across - 0.5) * MAX_TILT_DEGREES * 2}deg`);
		face.style.setProperty('--glare-x', `${across * 100}%`);
		face.style.setProperty('--glare-y', `${down * 100}%`);
	}

	function settle(event: PointerEvent & { currentTarget: HTMLButtonElement }) {
		for (const name of ['--tilt-x', '--tilt-y', '--glare-x', '--glare-y']) {
			event.currentTarget.style.removeProperty(name);
		}
	}
</script>

<div
	class="wallet"
	style:--stowed={stowed.length}
	style:--notch-half-width="{NOTCH_HALF_WIDTH_SHARE * 100}cqw"
	style:--notch-depth="{NOTCH_DEPTH}px"
>
	<div class="hide back" aria-hidden="true"></div>

	{#if cards.length === 0}
		<div class="slot-empty">Cards you save at checkout show up here.</div>
	{/if}

	<ul class="cards" aria-label="Saved cards">
		{#each cards as card (card.id)}
			{@const out = card.id === selectedId}
			{@const art = card.artUrl && !brokenArt.includes(card.artUrl) ? card.artUrl : ''}
			{@const color = cardColor(card.color ?? '')}
			<li class="holder" class:out style:--slot={slotOf(card)}>
				<button
					type="button"
					class="face {brandKey(card.brand)}"
					style:--from={color?.from}
					style:--to={color?.to}
					aria-pressed={out}
					aria-label="{brandName(card.brand)} ending {card.last4}, expires {expiryLabel(card)}"
					onclick={() => {
						onselect(card.id);
					}}
					onpointermove={tilt}
					onpointerleave={settle}
				>
					{#if art}
						<img
							class="art"
							src={art}
							alt=""
							onerror={() => {
								brokenArt.push(art);
							}}
						/>
						<span class="art-number">•••• {card.last4}</span>
					{:else}
						<span class="top">
							<span class="brand">{cardTitle(card)}</span>
							<span class="funding">
								{isExpired(card, NOW) ? 'Expired' : fundingName(card.funding)}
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
				</button>
			</li>
		{/each}
	</ul>

	<div
		class="pocket"
		aria-hidden="true"
		bind:clientWidth={pocketWidth}
		bind:clientHeight={pocketHeight}
	>
		<div class="hide skin"></div>
		{#if pocketWidth > 0}
			<svg class="stitch" viewBox="0 0 {pocketWidth} {pocketHeight}">
				<path d={thread} />
			</svg>
		{/if}
		<span class="emboss">better-guests</span>
	</div>
</div>

<style>
	.wallet {
		--inset: 18px;
		--peek: 48px;
		--lift: 20px;
		--card-height: calc((100cqw - 2 * var(--inset)) / 1.586);
		--stack-top: calc(var(--card-height) + var(--lift) + 22px);
		--pocket-top: calc(var(--stack-top) + var(--stowed) * var(--peek) + 6px);
		--pocket-height: calc(var(--card-height) - var(--peek) + 18px);
		position: relative;
		width: min(380px, 100%);
		margin-inline: auto;
		container-type: inline-size;
	}
	.wallet::after {
		content: '';
		display: block;
		height: calc(var(--pocket-top) + var(--pocket-height));
	}
	.hide {
		position: absolute;
		right: 0;
		left: 0;
		background:
			url('/leather-grain.jpg') 0 0 / 220px 220px,
			radial-gradient(120% 140% at 30% 0%, #f0701f 0%, var(--bg-accent) 55%, #b64306 100%);
		background-blend-mode: soft-light, normal;
	}
	.back {
		top: calc(var(--stack-top) - 26px);
		bottom: 8px;
		border-radius: 28px 28px 34px 34px;
		outline: 2px dashed rgba(255, 232, 210, 0.75);
		outline-offset: -11px;
		filter: brightness(0.62);
		box-shadow: inset 0 3px 10px rgba(0, 0, 0, 0.45);
	}
	.pocket {
		position: absolute;
		top: var(--pocket-top);
		right: 0;
		left: 0;
		z-index: 30;
		display: grid;
		place-items: center;
		height: var(--pocket-height);
		filter: drop-shadow(0 -5px 8px rgba(60, 20, 0, 0.4))
			drop-shadow(0 16px 16px rgba(60, 20, 0, 0.3));
		pointer-events: none;
		transition: top 420ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.skin {
		top: 0;
		bottom: 0;
		border-radius: 18px 18px 34px 34px;
		box-shadow:
			inset 0 2px 0 rgba(255, 226, 205, 0.45),
			inset 0 -6px 14px rgba(90, 30, 0, 0.45);
		mask-image: radial-gradient(
			ellipse var(--notch-half-width) var(--notch-depth) at 50% 0,
			transparent 98%,
			#000 100%
		);
	}
	.skin::after {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(
			ellipse var(--notch-half-width) var(--notch-depth) at 50% 0,
			rgba(255, 226, 205, 0.6) 100%,
			rgba(255, 226, 205, 0) 108%
		);
	}
	.stitch {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		fill: none;
		stroke: rgba(255, 232, 210, 0.75);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.emboss {
		position: relative;
		color: rgba(95, 32, 0, 0.7);
		font-size: 19px;
		font-weight: 600;
		letter-spacing: -0.04em;
		text-shadow: 0 1px 0 rgba(255, 220, 195, 0.45);
	}
	.cards {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.holder {
		position: absolute;
		top: 0;
		right: var(--inset);
		left: var(--inset);
		z-index: calc(2 + var(--slot));
		height: var(--card-height);
		transform: translateY(calc(var(--stack-top) + var(--slot) * var(--peek)));
		perspective: 900px;
		transition: transform 420ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.holder.out {
		z-index: 40;
		transform: translateY(var(--lift));
	}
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
		border: 0;
		border-radius: 16px;
		background: linear-gradient(135deg, var(--from), var(--to));
		color: #ffffff;
		font: inherit;
		text-align: left;
		cursor: pointer;
		transform: rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg));
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.38),
			inset 0 -1px 0 rgba(0, 0, 0, 0.4),
			0 -3px 12px rgba(0, 0, 0, 0.22);
		transition:
			transform 160ms ease-out,
			translate 220ms cubic-bezier(0.2, 0.8, 0.2, 1),
			box-shadow 220ms ease-out;
	}
	.out .face {
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.45),
			0 2px 0 rgba(0, 0, 0, 0.35),
			0 20px 30px -12px rgba(0, 0, 0, 0.5);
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
	.face::after {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(
			90% 120% at var(--glare-x, 18%) var(--glare-y, 0%),
			rgba(255, 255, 255, 0.28),
			rgba(255, 255, 255, 0) 55%
		);
		pointer-events: none;
	}
	.holder:not(.out) .face:hover,
	.holder:not(.out) .face:focus-visible {
		translate: 0 -10px;
	}
	.face:focus-visible {
		outline: 3px solid var(--bg-focus);
		outline-offset: -3px;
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
	.slot-empty {
		position: absolute;
		top: var(--lift);
		right: var(--inset);
		left: var(--inset);
		display: grid;
		place-items: center;
		box-sizing: border-box;
		height: var(--card-height);
		padding: 24px;
		border: 2px dashed var(--bg-secondary-border);
		border-radius: 16px;
		color: var(--bg-ink-2);
		font-size: 15px;
		text-align: center;
	}
	@media (max-width: 720px) {
		.back {
			outline-width: 1px;
			outline-offset: -10px;
		}
		.stitch {
			stroke-width: 1;
			stroke-dasharray: 3 2;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.holder,
		.pocket,
		.face {
			transition: none;
		}
		.face {
			transform: none;
		}
	}
</style>
