<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	interface Props {
		label?: string;
		tone?: 'solid' | 'onDark' | 'bare';
		size?: 'md' | 'sm';
		href?: string;
		onclick?: () => void;
	}

	let { label = 'Close', tone = 'solid', size = 'md', href, onclick }: Props = $props();

	const iconSize = $derived(size === 'sm' ? 14 : 20);
</script>

{#if href}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a class="bg-close {tone} {size}" data-close-button {href} aria-label={label}>
		<Icon name="close" size={iconSize} />
	</a>
{:else}
	<button
		class="bg-close {tone} {size}"
		data-close-button
		type="button"
		aria-label={label}
		{onclick}
	>
		<Icon name="close" size={iconSize} />
	</button>
{/if}

<style>
	.bg-close {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--bg-radius-pill);
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		user-select: none;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.sm {
		position: relative;
		width: 22px;
		height: 22px;
	}
	.sm::after {
		position: absolute;
		inset: -11px;
		content: '';
	}
	.solid {
		background: var(--bg-sunken);
		color: var(--bg-ink);
	}
	.bare {
		background: transparent;
		color: var(--bg-ink);
	}
	.onDark {
		background: rgba(255, 255, 255, 0.16);
		color: #ffffff;
	}
	.bg-close:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.onDark:focus-visible {
		outline-color: #ffffff;
	}
	@media (hover: hover) {
		.solid:hover {
			background: var(--bg-clear);
		}
		.bare:hover {
			background: var(--bg-sunken);
		}
		.onDark:hover {
			background: rgba(255, 255, 255, 0.28);
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.bg-close:active :global(.icon) {
			transform: scale(0.82);
		}
	}
</style>
