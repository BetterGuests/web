<script lang="ts">
	import { tick } from 'svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import {
		setSiteBarProps,
		siteBarElement,
		siteBarReady,
		type SiteBarProps
	} from '#lib/ui/siteBar.svelte.ts';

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
		void tick().then(() => {
			node.append(siteBarElement());
		});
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
