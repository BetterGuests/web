<script lang="ts">
	import { getAllContexts, onMount } from 'svelte';
	import { provideSiteBarContext, siteBarElement } from '#lib/ui/siteBar.svelte.ts';

	provideSiteBarContext(getAllContexts());

	onMount(() => {
		siteBarElement();
	});
</script>
