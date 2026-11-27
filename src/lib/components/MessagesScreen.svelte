<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount, type Snippet } from 'svelte';
	import { page } from '$app/state';
	import { listConversations, type Conversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import ConversationList from '#lib/components/ConversationList.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import AutoMessageListings from '#lib/components/AutoMessageListings.svelte';
	import DashboardTabs from '#lib/components/DashboardTabs.svelte';
	import { HOST_TABS } from '#lib/content/dashboardTabs.ts';
	import { setInbox } from '#lib/messages/inbox.ts';

	type Phase = 'loading' | 'ready' | 'error';

	const INBOX_FRAMES = new Set(['message', 'message_deleted', 'booking', 'ready']);

	let { hosting = false, children }: { hosting?: boolean; children: Snippet } = $props();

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

	async function refresh() {
		try {
			conversations = await listConversations();
			phase = 'ready';
		} catch {
			return;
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

{#snippet hostTabs()}
	<DashboardTabs tabs={HOST_TABS} label="Dashboard" />
{/snippet}

<div class="screen" class:reading={activeId}>
	<SiteBar
		back={hosting}
		center={hosting ? hostTabs : undefined}
		hideOnMobile={Boolean(activeId)}
	/>
	<div class="panes">
		<aside class="inbox" aria-labelledby="inbox-heading">
			<h2 id="inbox-heading">Messages</h2>
			{#if hosting}
				<div class="automatic"><AutoMessageListings /></div>
			{/if}
			{#if phase === 'loading'}
				<div class="bg-state-fill placeholders" aria-busy="true">
					{#each [1, 2, 3] as placeholder (placeholder)}
						<Skeleton height="72px" radius="18px" />
					{/each}
				</div>
			{:else if phase === 'error'}
				<ProblemScreen error={failure} onretry={load} />
			{:else if conversations.length === 0}
				<ProfileEmpty
					image="/icons/guests.png"
					title="No messages yet"
					message="Conversations with your hosts and guests will show up here."
					actionLabel={hosting ? undefined : 'Find a stay'}
					href={hosting ? undefined : '/'}
				/>
			{:else}
				<ConversationList {conversations} {activeId} onchange={refresh} />
			{/if}
		</aside>
		<main class="chat">
			{@render children()}
		</main>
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
		padding-inline: var(--bg-page-x);
		border-top: 1px solid var(--bg-hairline);
	}
	.inbox {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		flex: 0 0 380px;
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
	.placeholders {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.chat {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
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
		.inbox {
			padding-bottom: calc(104px + env(safe-area-inset-bottom));
		}
		.reading .panes {
			padding-inline: 0;
			border-top: 0;
		}
	}
</style>
