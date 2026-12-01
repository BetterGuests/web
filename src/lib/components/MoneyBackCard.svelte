<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { Button, CheckMark, moneyRainInside, prefersReducedMotion } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import { formatMoney } from '#lib/cashback/bundles.ts';
	import { capNote, offeredBack } from '#lib/cashback/constants.ts';
	import type { CashBackGroup } from '#lib/stays/types.ts';
	import { isRoomEarned, previewRooms } from '#lib/cashback/preview.ts';
	import { createReplayGate } from '#lib/cashback/replayGate.ts';
	import { openHowItWorks } from '#lib/content/howItWorks.svelte.ts';

	const STEP_MS = 240;
	const REPLAY_REST_MS = 2000;

	interface Props {
		offer?: readonly CashBackGroup[];
		limit?: number;
		cleaningFee?: number;
	}

	let { offer, limit, cleaningFee = 0 }: Props = $props();

	const rooms = $derived(previewRooms(offer));
	const steps = $derived(rooms.flatMap((room) => room.tasks).length);
	const offered = $derived(offeredBack(offer));
	const total = $derived(Math.min(limit ?? offered, offered));
	const note = $derived(capNote(offered, total));

	let checkedSteps = $state(0);
	let explainerOpen = $state(false);

	const playOnIntent: Attachment<HTMLElement> = (card) => {
		const gate = createReplayGate((done) => {
			if (prefersReducedMotion()) {
				checkedSteps = steps;
				done();
				return () => undefined;
			}
			let stopRain: (() => void) | undefined;
			checkedSteps = 0;
			const timer = setInterval(() => {
				checkedSteps += 1;
				if (checkedSteps < steps) return;
				clearInterval(timer);
				stopRain = moneyRainInside(card, done);
			}, STEP_MS);
			return () => {
				clearInterval(timer);
				stopRain?.();
			};
		}, REPLAY_REST_MS);

		const listeners = new AbortController();
		const { signal } = listeners;
		card.addEventListener(
			'pointerenter',
			(event) => {
				if (event.pointerType === 'mouse') gate.request();
			},
			{ signal }
		);
		card.addEventListener(
			'pointerleave',
			(event) => {
				if (event.pointerType === 'mouse') gate.withdraw();
			},
			{ signal }
		);
		card.addEventListener(
			'pointerup',
			(event) => {
				if (event.pointerType === 'mouse') return;
				if (event.target instanceof Element && event.target.closest('button')) return;
				gate.request();
			},
			{ signal }
		);
		card.addEventListener(
			'focusin',
			(event) => {
				if (event.target instanceof Element && event.target.matches(':focus-visible')) {
					gate.request();
				}
			},
			{ signal }
		);
		card.addEventListener('focusout', gate.withdraw, { signal });

		return () => {
			listeners.abort();
			gate.dispose();
		};
	};
</script>

<article class="money" {@attach playOnIntent}>
	{#if cleaningFee > 0}
		<h2>Get your <span class="total">{formatMoney(total)}</span> cleaning fee back</h2>
		<p class="copy">
			It is part of your price. Take a photo of each chore, and its share goes back to your card.
			Your host keeps the share for a chore with no photo or a photo they reject.
		</p>
	{:else}
		<h2>Earn up to <span class="total">{formatMoney(total)}</span> back</h2>
		<p class="copy">
			Optional tasks at checkout. After you check out, take a photo of each task, and money goes
			back to your card for every finished bundle. Never more than 25% of what you pay.
		</p>
	{/if}
	{#if note}
		<p class="copy">{note}</p>
	{/if}
	<div class="rooms">
		{#each rooms as room (room.name)}
			<section class="room" aria-label={room.name}>
				<h3>
					<span class="room-name">
						<Icon name={room.icon} size={20} />
						{room.name}
					</span>
					<span class="amount" class:earned={isRoomEarned(room, checkedSteps)}>
						+{formatMoney(room.amount)}
					</span>
				</h3>
				<ul>
					{#each room.tasks as task (task.label)}
						{@const done = task.step <= checkedSteps}
						<li class:done>
							<img src="/icons/{task.image}.webp" alt="" width="56" height="56" loading="lazy" />
							<span class="label">{task.label}</span>
							<span class="plus" aria-hidden="true">
								+
								<svg viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="1.5">
									<rect x="1" y="1" width="22" height="14" rx="3" />
									<circle cx="12" cy="8" r="3.5" />
								</svg>
							</span>
							<CheckMark checked={done} />
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
	<div class="wide-action">
		<Button
			variant="secondary"
			size="md"
			onclick={() => {
				openHowItWorks('cashback');
			}}
		>
			How money back works
		</Button>
	</div>
	<div class="phone-action">
		<Button
			variant="secondary"
			size="md"
			fullWidth
			onclick={() => {
				explainerOpen = true;
			}}
		>
			Show more
		</Button>
	</div>
</article>

<Modal bind:open={explainerOpen} title="How money back works">
	<div class="explainer">
		<p class="copy">
			{#if cleaningFee > 0}
				Snap a photo of each chore, and its share of your cleaning fee goes back to your card. Your
				host has 72 hours after checkout to reject a photo.
			{:else}
				Do a bundle, snap a photo of each task, and its amount goes back to your card. Every task is
				optional. Your host has 72 hours after checkout to reject a photo.
			{/if}
		</p>
		{#each rooms as room (room.name)}
			<section aria-label={room.name}>
				<h3>
					<span class="room-name">
						<Icon name={room.icon} size={20} />
						{room.name}
					</span>
					<span class="amount earned">+{formatMoney(room.amount)}</span>
				</h3>
				<ul class="gallery">
					{#each room.tasks as task (task.label)}
						<li>
							<img src="/icons/{task.image}.webp" alt="" width="88" height="88" loading="lazy" />
							{task.label}
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</Modal>

<style>
	.money {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 24px;
		container-type: inline-size;
	}
	h2,
	h3 {
		margin: 0;
		font-weight: 500;
	}
	h2 {
		font-size: 22px;
		letter-spacing: -0.03em;
	}
	h3 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 17px;
	}
	.room-name {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}
	.copy {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.6;
	}
	.rooms,
	.room,
	ul {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.rooms {
		gap: 24px;
	}
	.room {
		gap: 16px;
		min-width: 0;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.room li {
		display: grid;
		grid-template-columns: 1fr auto auto;
		grid-template-areas:
			'art plus check'
			'label label label';
		align-items: center;
		gap: 16px 8px;
		padding: 16px;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		font-size: 15px;
	}
	img {
		width: 56px;
		height: 56px;
		object-fit: contain;
	}
	.room img {
		grid-area: art;
	}
	.label {
		grid-area: label;
	}
	.total,
	.amount,
	.plus {
		color: var(--bg-verified-ink);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.amount {
		visibility: hidden;
	}
	.amount.earned {
		visibility: visible;
	}
	.plus {
		grid-area: plus;
		display: inline-flex;
		align-items: center;
		gap: 3px;
		opacity: 0;
		translate: 0 8px;
	}
	.plus svg {
		width: 24px;
		height: 16px;
	}
	.done .plus {
		opacity: 1;
		translate: 0;
	}
	.room li :global(.check-mark) {
		grid-area: check;
	}
	.wide-action {
		align-self: flex-start;
	}
	.phone-action {
		display: none;
	}
	.explainer {
		display: flex;
		flex-direction: column;
		gap: 32px;
	}
	.explainer .copy,
	.gallery li {
		font-weight: 500;
	}
	.explainer section {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.gallery {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
	}
	.gallery li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		padding: 16px 8px;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		font-size: 14px;
		text-align: center;
	}
	.gallery img {
		width: 88px;
		max-width: 100%;
		height: 88px;
	}
	@container (min-width: 680px) {
		.rooms {
			flex-direction: row;
			gap: 32px;
		}
		.room {
			flex: 1 1 0;
		}
		h3 {
			font-size: 16px;
		}
		.room-name {
			gap: 6px;
			white-space: nowrap;
		}
	}
	@container (max-width: 679px) {
		@media (min-width: 721px) {
			.room li {
				display: flex;
				gap: 16px;
				min-height: 88px;
				padding: 16px 20px 16px 16px;
			}
			.label {
				flex: 1;
			}
		}
	}
	@media (max-width: 720px) {
		.room:not(:first-child),
		.wide-action {
			display: none;
		}
		.room ul {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.room li {
			padding: 12px;
		}
		.phone-action {
			display: block;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.plus {
			transition:
				opacity 200ms var(--bg-hover-ease),
				translate 320ms var(--bg-card-ease);
		}
		.room .amount.earned {
			animation: earned-pop 380ms var(--bg-card-ease);
		}
	}
	@keyframes earned-pop {
		40% {
			scale: 1.25;
		}
	}
</style>
