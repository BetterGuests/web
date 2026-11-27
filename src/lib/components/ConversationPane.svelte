<script lang="ts">
	import { page } from '$app/state';
	import ConversationThread from '#lib/components/ConversationThread.svelte';
	import { getInbox } from '#lib/messages/inbox.ts';

	const inbox = getInbox();
	const conversationId = $derived(page.params.conversationId ?? '');
</script>

{#key conversationId}
	<ConversationThread
		{conversationId}
		seed={inbox.find(conversationId)}
		onactivity={inbox.refresh}
	/>
{/key}
