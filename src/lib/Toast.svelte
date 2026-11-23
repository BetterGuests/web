<script>
	import { fly } from 'svelte/transition';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { toasts, dismissToast } from '#lib/toast.svelte.js';
	import { motionMs } from '#lib/motion.js';
</script>

<div class="stack" role="region" aria-label="Notifications">
	{#each toasts.items as item (item.id)}
		<div
			class="toast"
			class:error={item.tone === 'error'}
			role={item.tone === 'error' ? 'alert' : 'status'}
			in:fly={{ y: -24, duration: motionMs(260), easing: cubicOut }}
			out:fly={{ y: -16, duration: motionMs(160), easing: cubicOut }}
			animate:flip={{ duration: motionMs(200) }}
		>
			<span class="dot" aria-hidden="true"></span>
			<p>{item.message}</p>
			<button type="button" aria-label="Dismiss" onclick={() => dismissToast(item.id)}>
				<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
					<path
						d="M6 6l12 12M18 6L6 18"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
					/>
				</svg>
			</button>
		</div>
	{/each}
</div>

<style>
	.stack {
		position: fixed;
		top: calc(16px + env(safe-area-inset-top));
		left: 50%;
		z-index: 80;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		width: max-content;
		max-width: calc(100% - 32px);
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
		background: var(--bg-card);
		box-shadow:
			var(--bg-shadow-floating),
			inset 0 0 0 1px var(--bg-hairline);
		color: var(--bg-ink);
		font-size: 14px;
		font-weight: 500;
		pointer-events: auto;
	}
	.dot {
		flex-shrink: 0;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--bg-ink-3);
	}
	.error .dot {
		background: var(--bg-error);
	}
	p {
		margin: 0;
		line-height: 1.4;
	}
	button {
		display: grid;
		flex-shrink: 0;
		place-items: center;
		width: 32px;
		height: 32px;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--bg-ink-2);
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		button:hover {
			background: var(--bg-sunken);
		}
	}
</style>
