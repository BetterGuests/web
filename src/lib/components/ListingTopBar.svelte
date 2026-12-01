<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/brand/index.ts';
	import Stamp from '#lib/components/Stamp.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import { toolSheet } from '#lib/ui/toolSheet.ts';

	interface Props {
		onexit: () => void;
		busy?: boolean;
		label?: string;
	}

	let { onexit, busy = false, label = 'Save and exit' }: Props = $props();

	const sheet = toolSheet();
</script>

{#if !sheet}
	<header class="listing-bar">
		<a class="brand" href={resolve('/')} aria-label="Better Guests home">
			<span class="coin"><Stamp size={30} color="currentColor" /></span>
			<span class="wordmark"><Wordmark /></span>
		</a>
		<Button variant="secondary" size="sm" loading={busy} onclick={onexit}>{label}</Button>
	</header>
{/if}

<style>
	.listing-bar {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		box-sizing: border-box;
		width: 100%;
		padding: 16px var(--bg-page-x);
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
		color: var(--bg-accent);
		text-decoration: none;
	}
	.coin {
		display: flex;
		flex-shrink: 0;
	}
	.wordmark {
		display: flex;
		min-width: 0;
		font-size: 24px;
	}
	.brand:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
		border-radius: 8px;
	}
</style>
