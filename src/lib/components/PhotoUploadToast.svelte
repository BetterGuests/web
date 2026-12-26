<script lang="ts">
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { motionMs } from '#lib/ui/motion.ts';

	interface Props {
		preview: string;
		done: number;
		total: number;
		added: number;
		finished: boolean;
	}

	let { preview, done, total, added, finished }: Props = $props();

	const progress = $derived(finished ? 1 : done / Math.max(total, 1));
	const message = $derived(
		finished
			? `${added} ${added === 1 ? 'photo' : 'photos'} added`
			: total > 1
				? `${done} of ${total} uploaded`
				: 'Uploading your photo'
	);
</script>

<div
	class="toast"
	role="status"
	in:fly={{ y: 24, duration: motionMs(260), easing: cubicOut }}
	out:fly={{ y: 16, duration: motionMs(160), easing: cubicOut }}
>
	<span class="thumb" class:finished>
		{#if preview}<img src={preview} alt="" />{/if}
		{#if finished}
			<span class="check" aria-hidden="true">
				<svg viewBox="0 0 24 24" width="12" height="12">
					<path
						d="M5 12.5l4.5 4.5L19 7.5"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</span>
		{/if}
	</span>
	<span class="body">
		<span class="message">{message}</span>
		<span class="track" aria-hidden="true">
			<span class="fill" style:scale={`${progress} 1`}></span>
		</span>
	</span>
</div>

<style>
	.toast {
		--toast-padding: 8px;
		--thumb-radius: 10px;
		position: fixed;
		bottom: calc(92px + env(safe-area-inset-bottom));
		left: 50%;
		z-index: 90;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 12px;
		width: min(300px, calc(100% - 32px));
		padding: var(--toast-padding) 16px var(--toast-padding) var(--toast-padding);
		border-radius: calc(var(--thumb-radius) + var(--toast-padding));
		background: var(--bg-primary);
		box-shadow: var(--bg-shadow-floating);
		color: var(--bg-on-primary);
		font-size: 14px;
		font-weight: 500;
		translate: -50% 0;
	}
	.thumb {
		position: relative;
		flex-shrink: 0;
		width: 40px;
		height: 40px;
		border-radius: var(--thumb-radius);
		background: color-mix(in srgb, var(--bg-on-primary) 18%, transparent);
	}
	.thumb img {
		display: block;
		width: 100%;
		height: 100%;
		border-radius: inherit;
		object-fit: cover;
	}
	.thumb:not(.finished) img {
		filter: saturate(0.6) brightness(0.85);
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
	.body {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	.message {
		font-variant-numeric: tabular-nums;
		line-height: 1.2;
	}
	.track {
		overflow: hidden;
		height: 4px;
		border-radius: var(--bg-radius-pill);
		background: color-mix(in srgb, var(--bg-on-primary) 20%, transparent);
	}
	.fill {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--bg-on-primary);
		transform-origin: left;
	}
	@media (prefers-reduced-motion: no-preference) {
		.fill {
			transition: scale 400ms cubic-bezier(0.22, 1, 0.36, 1);
		}
		.thumb:not(.finished) img {
			animation: thumb-breathe 1.4s ease-in-out infinite;
		}
	}
	@keyframes thumb-breathe {
		50% {
			opacity: 0.6;
		}
	}
</style>
