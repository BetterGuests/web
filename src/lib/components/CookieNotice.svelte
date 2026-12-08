<script lang="ts">
	import Button from '#lib/brand/components/Button.svelte';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { consent, initConsent, setConsent } from '#lib/content/consent.svelte.ts';
	import { motionMs } from '#lib/ui/motion.ts';

	onMount(initConsent);
</script>

{#if consent.ready && consent.open}
	<div
		class="toast"
		role="region"
		aria-label="Cookie choices"
		transition:fly={{ y: 24, duration: motionMs(260), easing: cubicOut }}
	>
		<p>
			We use essential cookies to run the site. Our analytics sets no cookie that identifies you. Ad
			cookies stay off unless you accept.
			<a href={resolve('/[slug]', { slug: 'cookies' })}>Cookie policy</a>
		</p>
		<div class="actions">
			<button
				type="button"
				class="decline"
				onclick={() => {
					setConsent('declined');
				}}>Decline</button
			>
			<Button
				variant="approve"
				size="sm"
				class="accept"
				onclick={() => {
					setConsent('accepted');
				}}>Accept</Button
			>
		</div>
	</div>
{/if}

<style>
	:global(:root[data-keyboard-open]) .toast {
		visibility: hidden;
	}
	.toast {
		position: fixed;
		bottom: calc(16px + env(safe-area-inset-bottom));
		left: 50%;
		z-index: 60;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 16px;
		width: max-content;
		max-width: calc(100% - 32px);
		padding: 8px 8px 8px 20px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-glass);
		box-shadow: var(--bg-shadow-floating);
		backdrop-filter: blur(18px) saturate(1.4);
		color: var(--bg-ink);
		font-size: 14px;
		font-weight: 500;
		translate: -50% 0;
	}
	p {
		margin: 0;
		line-height: 1.4;
	}
	a {
		color: inherit;
		text-underline-offset: 3px;
		white-space: nowrap;
	}
	.actions {
		display: flex;
		flex-shrink: 0;
		gap: 8px;
	}
	button {
		height: 36px;
		padding: 0 16px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		font: inherit;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.decline {
		background: transparent;
		color: var(--bg-ink);
		box-shadow: inset 0 0 0 1px var(--bg-secondary-border);
	}
	button:focus-visible,
	a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.decline:hover {
			background: var(--bg-sunken);
		}
	}
	@media (max-width: 720px) {
		.toast {
			bottom: calc(96px + env(safe-area-inset-bottom));
			flex-direction: column;
			align-items: stretch;
			gap: 12px;
			width: calc(100% - 32px);
			padding: var(--bg-card-pad);
			border-radius: var(--bg-radius-card);
			corner-shape: var(--bg-corner);
		}
		.actions button,
		.actions :global(.accept) {
			flex: 1;
		}
	}
</style>
