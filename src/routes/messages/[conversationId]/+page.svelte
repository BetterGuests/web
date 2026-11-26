<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { listConversations, type Conversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import ConversationList from '#lib/components/ConversationList.svelte';
	import ConversationThread from '#lib/components/ConversationThread.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';

	const conversationId = $derived(page.params.conversationId ?? '');

	let conversations = $state<Conversation[]>([]);

	async function refreshList() {
		try {
			conversations = await listConversations();
		} catch {
			return;
		}
	}

	onMount(() => {
		void refreshList();
		return subscribeRealtime((frame) => {
			if (frame.type === 'message' || frame.type === 'ready') void refreshList();
		});
	});
</script>

<div class="screen">
	<SiteBar hideOnMobile />
	<div class="panes">
		<main class="main">
			{#key conversationId}
				<ConversationThread {conversationId} onactivity={refreshList} />
			{/key}
		</main>
		<aside class="inbox" aria-labelledby="inbox-heading">
			<h2 id="inbox-heading">Messages</h2>
			<ConversationList {conversations} activeId={conversationId} />
		</aside>
	</div>
</div>

<style>
	:global(body) {
		margin: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
		-webkit-font-smoothing: antialiased;
	}
	.screen {
		display: flex;
		flex-direction: column;
		height: 100dvh;
		overflow: hidden;
	}
	.panes {
		display: flex;
		flex: 1;
		min-height: 0;
		border-top: 1px solid var(--bg-hairline);
	}
	.main {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
	}
	.inbox {
		box-sizing: border-box;
		flex: 0 0 360px;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 16px;
		border-left: 1px solid var(--bg-hairline);
	}
	h2 {
		margin: 0 0 12px;
		font-size: 20px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	@media (max-width: 960px) {
		.inbox {
			display: none;
		}
	}
	@media (max-width: 720px) {
		.panes {
			border-top: 0;
		}
	}
</style>
