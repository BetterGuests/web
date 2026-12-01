<script lang="ts">
	import { tick } from 'svelte';
	import { Button, fireworks, prefersReducedMotion } from '#lib/brand/index.ts';
	import Stamp from '#lib/components/Stamp.svelte';
	import { closeVerifiedBadge, verifiedBadge } from '#lib/content/verifiedBadge.svelte.ts';

	const CONFIRM_BEAT_MS = 1400;
	const STAMP_SIZE = 80;

	let layer = $state<HTMLElement | null>(null);
	let action = $state<HTMLDivElement | null>(null);
	let stampReady = $state(false);

	$effect(() => {
		if (!layer) return;
		if (verifiedBadge.isOpen && !layer.matches(':popover-open')) layer.showPopover();
		if (!verifiedBadge.isOpen && layer.matches(':popover-open')) layer.hidePopover();
	});

	$effect(() => {
		if (!verifiedBadge.isOpen) {
			stampReady = false;
			return;
		}
		const delay = prefersReducedMotion() ? 0 : CONFIRM_BEAT_MS;
		const timer = setTimeout(() => {
			stampReady = true;
			void tick().then(() => {
				action?.querySelector('button')?.focus();
			});
			void fireworks();
		}, delay);
		return () => {
			clearTimeout(timer);
		};
	});

	function handleKey(event: KeyboardEvent) {
		if (verifiedBadge.isOpen && event.key === 'Escape') closeVerifiedBadge();
	}
</script>

<svelte:window onkeydown={handleKey} />

<div
	bind:this={layer}
	class="layer"
	popover="manual"
	role="dialog"
	aria-modal="true"
	aria-label="ID verified"
>
	<button class="scrim" type="button" tabindex="-1" aria-label="Close" onclick={closeVerifiedBadge}
	></button>
	<div class="card">
		<div class="stamp">
			{#if stampReady}
				<Stamp size={STAMP_SIZE} color="var(--bg-bubble-sent)" stamping />
			{:else}
				<span class="spinner" aria-hidden="true"></span>
			{/if}
		</div>
		<h2 class="bg-popup-headline" role="status">
			{stampReady ? 'ID verified' : 'Confirming your ID'}
		</h2>
		<p class="sub">
			{stampReady ? 'Your badge now shows on your profile.' : 'One moment while we finish up.'}
		</p>
		<div class="action" bind:this={action}>
			<Button size="md" disabled={!stampReady} onclick={closeVerifiedBadge}>Continue</Button>
		</div>
	</div>
</div>

<style>
	.layer {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		max-width: none;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		overflow: hidden;
	}
	.layer:popover-open {
		display: grid;
		place-items: center;
	}
	.scrim {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		background: color-mix(in srgb, var(--bg-ground) 72%, transparent);
		backdrop-filter: blur(10px);
		cursor: default;
	}
	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		box-sizing: border-box;
		width: min(88vw, 360px);
		padding: 36px 16px 16px;
		border-radius: var(--bg-radius-action-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		text-align: center;
	}
	.stamp {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 80px;
		height: 80px;
	}
	.spinner {
		width: 56px;
		height: 56px;
		box-sizing: border-box;
		border: 3px solid var(--bg-hairline);
		border-top-color: var(--bg-bubble-sent);
		border-radius: var(--bg-radius-pill);
	}
	.sub {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.action {
		width: 100%;
		margin-top: 12px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.layer:popover-open .scrim {
			animation: badge-fade 320ms ease-out both;
		}
		.layer:popover-open .card {
			animation: badge-rise 420ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.spinner {
			animation: badge-spin 900ms linear infinite;
		}
	}
	@keyframes badge-spin {
		to {
			transform: rotate(360deg);
		}
	}
	@keyframes badge-fade {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	@keyframes badge-rise {
		from {
			opacity: 0;
			transform: translateY(14px) scale(0.97);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}
	@media (max-width: 720px) {
		.stamp {
			width: 64px;
			height: 64px;
		}
		.stamp :global(svg) {
			width: 64px;
			height: 64px;
		}
	}
</style>
