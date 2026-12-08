<script lang="ts">
	import { fly } from 'svelte/transition';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { toasts } from '#lib/ui/toast.svelte.ts';
	import { motionMs } from '#lib/ui/motion.ts';

	let stack = $state<HTMLDivElement>();

	$effect(() => {
		const count = toasts.items.length;
		if (!stack) return;
		if (stack.matches(':popover-open')) stack.hidePopover();
		if (count > 0) stack.showPopover();
	});
</script>

<div bind:this={stack} class="stack" popover="manual" role="region" aria-label="Notifications">
	{#each toasts.items as item (item.id)}
		<div
			class="toast"
			role="alert"
			in:fly={{ y: 24, duration: motionMs(260), easing: cubicOut }}
			out:fly={{ y: 16, duration: motionMs(160), easing: cubicOut }}
			animate:flip={{ duration: motionMs(200) }}
		>
			<p>{item.message}</p>
		</div>
	{/each}
</div>

<style>
	.stack {
		position: fixed;
		inset: auto;
		bottom: calc(96px + env(safe-area-inset-bottom));
		left: 50%;
		z-index: 80;
		display: flex;
		flex-direction: column-reverse;
		align-items: center;
		gap: 8px;
		width: max-content;
		max-width: calc(100% - 32px);
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		overflow: visible;
		pointer-events: none;
		translate: -50% 0;
	}
	.toast {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		max-width: 100%;
		padding: 8px 16px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-error);
		font-size: 14px;
		font-weight: 500;
		pointer-events: auto;
	}
	@media (min-width: 721px) {
		.stack {
			bottom: 168px;
		}
	}
	p {
		margin: 0;
		line-height: 1.4;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
</style>
