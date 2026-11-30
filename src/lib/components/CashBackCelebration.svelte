<script lang="ts">
	import { tick } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { Button, fireworks, moneyRain } from '#lib/brand/index.ts';
	import { markNotificationRead } from '#lib/api/notifications.ts';
	import {
		pickCelebration,
		type CashBackCelebration
	} from '#lib/notifications/cashbackCelebration.ts';
	import { notificationState, refreshUnread } from '#lib/notifications/notificationState.svelte.ts';

	const FIREWORK_SHELLS = 7;
	const BILLS = 70;
	const COINS = 36;
	const PREVIEW_PARAM = 'celebrate';
	const PREVIEW: CashBackCelebration = {
		notificationId: 'preview',
		bookingId: 'preview',
		amount: '$37.50',
		hostReviewed: true
	};

	const shown = new SvelteSet<string>();
	let current = $state<CashBackCelebration | null>(null);
	let heading = $state<HTMLHeadingElement>();
	let returnFocus: HTMLElement | null = null;

	const previewing = $derived(import.meta.env.DEV && page.url.searchParams.has(PREVIEW_PARAM));

	$effect(() => {
		if (current) return;
		const next = previewing
			? shown.has(PREVIEW.notificationId)
				? null
				: PREVIEW
			: pickCelebration(notificationState.items, shown);
		if (next) void open(next);
	});

	async function open(celebration: CashBackCelebration) {
		shown.add(celebration.notificationId);
		returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		current = celebration;
		await tick();
		heading?.focus();
		await fireworks({ shells: FIREWORK_SHELLS });
		if (stillShowing(celebration)) {
			await moneyRain({ bills: BILLS, coins: COINS });
		}
	}

	function stillShowing(celebration: CashBackCelebration): boolean {
		return current !== null && current.notificationId === celebration.notificationId;
	}

	async function close() {
		const done = current;
		current = null;
		returnFocus?.focus();
		if (!done || done.notificationId === PREVIEW.notificationId) return;
		try {
			await markNotificationRead(done.notificationId);
		} finally {
			await refreshUnread();
		}
	}

	function onKey(event: KeyboardEvent) {
		if (current && event.key === 'Escape') void close();
	}
</script>

<svelte:window onkeydown={onKey} />

{#if current}
	<div class="scrim">
		<div
			class="sheet"
			role="dialog"
			aria-modal="true"
			aria-labelledby="cash-back-heading"
			aria-describedby="cash-back-body"
		>
			<span class="badge" aria-hidden="true">
				<img src="/icons/cash-stack.webp" alt="" width="80" height="80" />
			</span>
			<p class="eyebrow">Congratulations</p>
			<h2
				id="cash-back-heading"
				class="bg-popup-headline heading"
				tabindex="-1"
				bind:this={heading}
			>
				{#if current.amount}<span class="money">+{current.amount}</span>{:else}Cash{/if} back.
			</h2>
			<p id="cash-back-body" class="lede">It can take 5-10 days to show up.</p>
			<div class="actions">
				<Button fullWidth onclick={close}>Woohoo!</Button>
				{#if current.hostReviewed && current.bookingId !== PREVIEW.bookingId}
					<Button
						variant="ghost"
						size="sm"
						href={resolve('/reviews/[bookingId]', { bookingId: current.bookingId })}
						onclick={close}>Read your review</Button
					>
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 2147482000;
		display: grid;
		align-items: end;
		justify-items: center;
		background: color-mix(in srgb, var(--bg-ink) 45%, transparent);
		animation: fade 240ms ease-out both;
	}
	.sheet {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		width: min(100%, 480px);
		box-sizing: border-box;
		padding: 32px 24px max(24px, env(safe-area-inset-bottom));
		border-radius: 28px 28px 0 0;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		text-align: center;
		animation: rise 420ms cubic-bezier(0.2, 0.9, 0.25, 1.15) both;
	}
	@media (min-width: 640px) {
		.scrim {
			align-items: center;
		}
		.sheet {
			border-radius: 28px;
		}
	}
	.badge {
		display: grid;
		place-items: center;
		width: 112px;
		height: 112px;
		border-radius: 50%;
		background: var(--bg-sunken);
		animation: pop 600ms 180ms cubic-bezier(0.2, 0.9, 0.25, 1.4) both;
	}
	.eyebrow {
		margin: 4px 0 0;
		color: var(--bg-accent);
		font-size: 13px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.heading {
		outline: none;
	}
	.money {
		color: var(--bg-verified-ink);
		font-variant-numeric: tabular-nums;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		width: 100%;
		margin-top: 8px;
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@keyframes rise {
		from {
			transform: translateY(40px);
			opacity: 0;
		}
	}
	@keyframes pop {
		from {
			transform: scale(0.4);
			opacity: 0;
		}
	}
	@media (max-width: 720px) {
		.badge {
			width: 96px;
			height: 96px;
		}
		.badge img {
			width: 64px;
			height: 64px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.scrim,
		.sheet,
		.badge {
			animation: none;
		}
	}
</style>
