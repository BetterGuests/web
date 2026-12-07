<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '#lib/brand/index.ts';

	interface Props {
		title: string;
		note?: string;
		action: string;
		onedit: () => void;
		children: Snippet;
	}

	let { title, note = '', action, onedit, children }: Props = $props();
</script>

<section aria-label={title}>
	<header>
		<div>
			<h2>{title}</h2>
			{#if note}<p>{note}</p>{/if}
		</div>
		<Button variant="secondary" size="sm" onclick={onedit}>{action}</Button>
	</header>
	{@render children()}
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 16px;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		font-size: 14px;
		line-height: 1.45;
		overflow-wrap: anywhere;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	h2 {
		margin: 0;
		font-size: 18px;
		font-weight: 500;
		letter-spacing: -0.02em;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
	}
</style>
