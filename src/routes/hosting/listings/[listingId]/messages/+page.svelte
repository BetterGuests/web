<script lang="ts">
	import { page } from '$app/state';
	import AutoMessagesEditor from '#lib/components/AutoMessagesEditor.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import { toolSheet } from '#lib/ui/toolSheet.ts';

	const sheet = toolSheet();
	const listingId = $derived(sheet?.listingId ?? page.params.listingId ?? '');
</script>

<PageShell title="Automatic messages">
	<AutoMessagesEditor {listingId} />
</PageShell>
