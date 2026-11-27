<script lang="ts">
	import { fly } from 'svelte/transition';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { toasts, dismissToast, undoToast } from '#lib/ui/toast.svelte.ts';
	import { motionMs } from '#lib/ui/motion.ts';
	import NotificationBadge from '#lib/components/NotificationBadge.svelte';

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
			role={item.tone === 'error' ? 'alert' : 'status'}
			in:fly={{ y: 24, duration: motionMs(260), easing: cubicOut }}
			out:fly={{ y: 16, duration: motionMs(160), easing: cubicOut }}
			animate:flip={{ duration: motionMs(200) }}
		>
			{#if item.image}
				<span class="thumb">
					<img src={item.image} alt="" />
					{#if item.check}
						<span class="check" aria-hidden="true">
							<svg viewBox="0 0 24 24" width="12" height="12">
								<path
									d="M5 12.5l4.5 4.5L19 7.5"
									fill="none"
									stroke="currentColor"
									stroke-width="2.5"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
						</span>
					{/if}
				</span>
			{:else if item.badge}
				<NotificationBadge count={item.badge} />
			{/if}
			<p>{item.message}</p>
			{#if item.undo}
				<button
					type="button"
					class="undo"
					onclick={() => {
						undoToast(item.id);
					}}
				>
					Undo
				</button>
			{/if}
			{#if item.action}
				<a
					class="action"
					href={item.action.href}
					onclick={() => {
						dismissToast(item.id);
					}}
				>
					{item.action.label}
				</a>
			{/if}
		</div>
	{/each}
</div>

<style>
	.stack {
		position: fixed;
		inset: auto;
		bottom: calc(64px + env(safe-area-inset-bottom));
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
		gap: 12px;
		max-width: 100%;
		padding: 8px 8px 8px 16px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-primary);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-on-primary);
		font-size: 14px;
		font-weight: 500;
		pointer-events: auto;
	}
	.toast:not(:has(.action, .undo)) {
		padding-right: 16px;
	}
	.thumb {
		position: relative;
		flex-shrink: 0;
		width: 32px;
		height: 32px;
		margin: 0 0 0 -8px;
	}
	.thumb img {
		display: block;
		width: 100%;
		height: 100%;
		border-radius: 8px;
		background: color-mix(in srgb, var(--bg-on-primary) 16%, transparent);
		object-fit: cover;
	}
	.check {
		position: absolute;
		right: -6px;
		bottom: -6px;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: var(--bg-card);
		box-shadow: 0 0 0 2px var(--bg-primary);
		color: var(--bg-ink);
	}
	p {
		margin: 0;
		line-height: 1.4;
	}
	.action {
		flex-shrink: 0;
		display: inline-flex;
		align-items: center;
		height: 32px;
		padding: 0 14px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-on-primary);
		color: var(--bg-primary);
		font-size: 13px;
		font-weight: 600;
		text-decoration: none;
		white-space: nowrap;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.undo {
		flex-shrink: 0;
		height: 32px;
		margin-left: -4px;
		padding: 0 14px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-on-primary);
		font: inherit;
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
		white-space: nowrap;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.action:focus-visible,
	.undo:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.action:hover {
			background: color-mix(in srgb, var(--bg-on-primary) 85%, var(--bg-primary));
		}
		.undo:hover {
			background: color-mix(in srgb, var(--bg-on-primary) 14%, transparent);
		}
	}
</style>
