<script>
	import { RowSkeleton } from '#lib/brand/index.js';

	/** @type {{ eager?: boolean, children: import('svelte').Snippet }} */
	let { eager = false, children } = $props();

	let host = $state();
	let seen = $state(false);
	const revealed = $derived(eager || seen);

	$effect(() => {
		if (revealed || !host) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					seen = true;
					observer.disconnect();
				}
			},
			{ rootMargin: '480px 0px' }
		);
		observer.observe(host);
		return () => observer.disconnect();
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
