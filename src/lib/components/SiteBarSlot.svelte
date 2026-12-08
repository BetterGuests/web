<script lang="ts">
	import { tick } from 'svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import {
		setSiteBarProps,
		siteBarElement,
		siteBarReady,
		type SiteBarProps
	} from '#lib/ui/siteBar.svelte.ts';

	// Where a page wants the site bar. The bar itself is one persistent instance owned by
	// the root layout; this slot hands it this page's props and adopts its element here,
	// so page geometry is unchanged. The server (and the first hydration) render the bar
	// inline, then swap to the persistent instance.
	const props: SiteBarProps = $props();

	let adopted = $state(siteBarReady());

	$effect.pre(() => {
		if (!import.meta.env.SSR) setSiteBarProps({ ...props });
	});

	function adopt(node: HTMLElement) {
		if (adopted) {
			node.append(siteBarElement());
			return;
		}
		adopted = true;
		void tick().then(() => node.append(siteBarElement()));
	}
</script>

<div class="site-bar-slot" {@attach adopt}>
	{#if !adopted}
		<SiteBar {...props} />
	{/if}
</div>

<style>
	.site-bar-slot {
		display: contents;
	}
</style>
