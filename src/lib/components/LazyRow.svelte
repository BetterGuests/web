<script lang="ts">
	import { RowSkeleton } from '#lib/brand/index.ts';

	import type { Snippet } from 'svelte';

	interface Props {
		eager?: boolean;
		children: Snippet;
	}

	let { eager = false, children }: Props = $props();

	let host = $state<HTMLDivElement>();
	let seen = $state(false);
	const revealed = $derived(eager || seen);

	$effect(() => {
		if (revealed || !host) return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					seen = true;
					observer.disconnect();
				}
			},
			{ rootMargin: '480px 0px' }
		);
		observer.observe(host);
		return () => {
			observer.disconnect();
		};
	});
</script>

<div bind:this={host} class="lazy">
	{#if revealed}
		{@render children()}
	{:else}
		<RowSkeleton header={false} />
	{/if}
</div>

<style>
	.lazy {
		display: block;
	}
</style>
