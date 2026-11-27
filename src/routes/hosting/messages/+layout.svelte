<script lang="ts">
	import type { Snippet } from 'svelte';
	import MessagesScreen from '#lib/components/MessagesScreen.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<MessagesScreen hosting>
	{@render children()}
</MessagesScreen>
