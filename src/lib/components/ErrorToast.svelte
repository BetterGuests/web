<script lang="ts">
	import { untrack } from 'svelte';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	let { message }: { message: string | undefined } = $props();

	$effect(() => {
		const text = message;
		if (!text) return;
		untrack(() => {
			showToast(text);
		});
	});
</script>
