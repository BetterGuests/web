<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount, type Snippet } from 'svelte';
	import { page } from '$app/state';
	import { listConversations, type Conversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { OtterPullToRefresh } from '#lib/brand/index.ts';
	import ConversationList from '#lib/components/ConversationList.svelte';
	import ConversationListing from '#lib/components/ConversationListing.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import AutomaticMessagesButton from '#lib/components/AutomaticMessagesButton.svelte';
	import { setInbox } from '#lib/messages/inbox.ts';
	import { hostState } from '#lib/stays/hostState.svelte.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	type Phase = 'loading' | 'ready' | 'error';

	const INBOX_FRAMES = new Set(['message', 'message_deleted', 'booking', 'ready']);

	let { children }: { children: Snippet } = $props();

	const activeId = $derived(page.params.conversationId);

	let phase = $state<Phase>('loading');
	let conversations = $state<Conversation[]>([]);
	let failure = $state<unknown>(null);

	async function load() {
		try {
			conversations = await listConversations();
			phase = 'ready';
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	async function reload() {
		conversations = await listConversations();
		phase = 'ready';
	}

	async function refresh() {
		try {
			await reload();
		} catch {
			return;
		}
	}

	async function pullToReload() {
		try {
			await reload();
		} catch (error) {
			showToast(toastMessage(error));
			throw error;
		}
	}

	setInbox({
		refresh,
		find: (id) => conversations.find((conversation) => conversation.id === id)
	});

	onMount(() => {
		void load();
		return subscribeRealtime((frame) => {
			if (INBOX_FRAMES.has(frame.type)) void refresh();
		});
	});
</script>

{#snippet emptyInbox(title: string, minHeight?: string)}
	<ProfileEmpty
		image="/icons/guests.png"
		{title}
		{minHeight}
		actionLabel={hostState.hosting ? undefined : 'Find a stay'}
		href={hostState.hosting ? undefined : '/'}
	/>
{/snippet}

{#snippet noCurrentMessages()}
	{@render emptyInbox('No current messages', '0')}
{/snippet}

<div class="screen" class:reading={activeId}>
	<SiteBar hideOnMobile={Boolean(activeId)} />
	<OtterPullToRefresh onrefresh={pullToReload}>
		<div class="panes">
			<aside class="inbox" aria-labelledby="inbox-heading">
				<h2 id="inbox-heading">Messages</h2>
				{#if hostState.hosting}
					<div class="automatic"><AutomaticMessagesButton /></div>
				{/if}
				{#if phase === 'loading'}
					<ConversationList conversations={[]} loading />
				{:else if phase === 'error'}
					<ProblemScreen error={failure} onretry={load} />
				{:else if conversations.length === 0}
					{@render emptyInbox('No messages yet')}
				{:else}
					<ConversationList
						{conversations}
						{activeId}
						empty={noCurrentMessages}
						onchange={refresh}
					/>
				{/if}
			</aside>
			<main class="chat">
				{@render children()}
			</main>
			{#if activeId && phase !== 'error'}
				<ConversationListing
					conversation={conversations.find((conversation) => conversation.id === activeId)}
				/>
			{/if}
		</div>
	</OtterPullToRefresh>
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
		--messages-head-height: 76px;
		--otter-pull-grow: 1;
		display: flex;
		flex-direction: column;
		height: 100dvh;
		overflow: hidden;
	}
	:global(:root[data-keyboard-open]) .screen.reading {
		position: fixed;
		top: var(--viewport-top);
		right: 0;
		left: 0;
		z-index: 50;
		height: var(--viewport-height);
		overflow: hidden;
		background: var(--bg-ground);
	}
	:global(:root[data-keyboard-open]) .screen.reading :is(.panes, .chat) {
		min-height: 0;
	}
	.panes {
		display: flex;
		flex: 1;
		min-height: 0;
		padding-inline: var(--bg-page-x);
		border-top: 1px solid var(--bg-hairline);
	}
	.inbox {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		flex: 0 0 380px;
		min-width: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		margin-left: -6px;
		padding: 24px 20px 24px 6px;
		border-right: 1px solid var(--bg-hairline);
	}
	h2 {
		margin: 0 0 16px;
		font-size: 24px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.automatic {
		display: flex;
		flex: none;
		flex-direction: column;
		min-width: 0;
		margin-bottom: 16px;
	}
	.chat {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
	}
	@media (min-width: 961px) {
		.panes {
			padding-inline: 0;
		}
		.inbox {
			margin-left: 0;
			padding: 20px 20px 24px;
		}
	}
	@media (max-width: 960px) {
		.inbox {
			flex: 1;
			padding-right: 6px;
			border-right: 0;
		}
		.chat {
			display: none;
		}
		.reading .inbox {
			display: none;
		}
		.reading .chat {
			display: flex;
		}
	}
	@media (max-width: 720px) {
		.screen {
			height: auto;
			min-height: 0;
			overflow: visible;
		}
		.panes {
			align-items: flex-start;
			min-height: auto;
		}
		.chat {
			min-height: auto;
		}
		.inbox {
			flex: 1;
			align-items: stretch;
			justify-content: flex-start;
			overflow-y: visible;
			padding-bottom: calc(92px + env(safe-area-inset-bottom));
		}
		.screen.reading {
			min-height: 100dvh;
		}
		.reading .panes {
			align-items: stretch;
			padding-inline: 0;
			border-top: 0;
		}
	}
</style>
