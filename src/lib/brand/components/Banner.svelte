<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		tone?: 'info' | 'error' | 'success';
		title?: string;
		children?: Snippet;
	}

	let { tone = 'info', title, children }: Props = $props();

	const icons = {
		info: 'M12 8v.01M12 11.5V16M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
		error: 'M12 7.5v5M12 16v.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
		success: 'M8 12.5l3 3 5-6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z'
	};
</script>

<div class="bg-banner {tone}" role={tone === 'error' ? 'alert' : 'status'}>
	<svg
		width="20"
		height="20"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.5"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"><path d={icons[tone]} /></svg
	>
	<div class="body">
		{#if title}<strong class="title">{title}</strong>{/if}
		{#if children}<div class="message">{@render children()}</div>{/if}
	</div>
</div>

<style>
	.bg-banner {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		font-family: var(--bg-sans);
		font-size: 14px;
		line-height: 1.4;
	}
	.info {
		background: var(--bg-sunken);
		color: var(--bg-ink);
	}
	.error {
		background: color-mix(in srgb, var(--bg-error) 12%, var(--bg-card));
		color: var(--bg-error);
	}
	.success {
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
	}
	svg {
		flex: 0 0 auto;
		margin-top: 1px;
	}
	.body {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.title {
		font-weight: 600;
	}
</style>
