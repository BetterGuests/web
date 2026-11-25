<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { isSignedIn } from '#lib/api/api.ts';
	import { listConversations, type Conversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { Avatar, Button, Skeleton } from '#lib/brand/index.ts';
	import Footer from '#lib/components/Footer.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';
	import { shortTime } from './messageTime.ts';

	type Phase = 'loading' | 'auth' | 'ready' | 'error';

	let phase = $state<Phase>('loading');
	let conversations = $state<Conversation[]>([]);

	async function load() {
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			conversations = await listConversations();
			phase = 'ready';
		} catch {
			phase = 'error';
		}
	}

	async function refreshQuietly() {
		try {
			conversations = await listConversations();
		} catch {
			return;
		}
	}

	onMount(() => {
		void load();
		return subscribeRealtime((frame) => {
			if (frame.type === 'message' || frame.type === 'ready') void refreshQuietly();
		});
	});
</script>

<svelte:head>
	<title>Messages · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="shell">
	<SiteBar />
	<main class="messages">
		<h1 class="serif">Messages</h1>
		{#if phase === 'loading'}
			<div class="list" aria-busy="true">
				{#each [1, 2, 3] as placeholder (placeholder)}
					<Skeleton height="72px" radius="18px" />
				{/each}
			</div>
		{:else if phase === 'auth'}
			<ProfileEmpty
				image="/icons/guests.png"
				title="Log in to see your messages"
				message="Conversations with your hosts and guests live here."
				actionLabel="Log in or sign up"
				onaction={load}
			/>
		{:else if phase === 'error'}
			<ProfileEmpty
				image="/icons/guests.png"
				title="We could not load your messages"
				message="Check your connection and try again."
				actionLabel="Try again"
				onaction={load}
			/>
		{:else if conversations.length === 0}
			<ProfileEmpty
				image="/icons/guests.png"
				title="No messages yet"
				message="Conversations with your hosts and guests will show up here."
			/>
		{:else}
			<ul class="list">
				{#each conversations as conversation (conversation.id)}
					<li>
						<a
							class="row"
							class:unread={conversation.unreadCount > 0}
							href={resolve('/messages/[conversationId]', { conversationId: conversation.id })}
						>
							<Avatar
								name={conversation.counterpartyName}
								src={conversation.counterpartyAvatarUrl}
								size="md"
							/>
							<span class="text">
								<span class="top">
									<span class="name">{conversation.counterpartyName}</span>
									<span class="when">{shortTime(conversation.lastMessageAt)}</span>
								</span>
								<span class="stay">{conversation.listingTitle}</span>
								<span class="preview">
									{conversation.lastMessagePreview || 'No messages yet. Say hello.'}
								</span>
							</span>
							{#if conversation.unreadCount > 0}
								<span class="badge" aria-label="{conversation.unreadCount} unread">
									{conversation.unreadCount}
								</span>
							{/if}
						</a>
					</li>
				{/each}
			</ul>
		{/if}
		{#if phase === 'ready'}
			<div class="more"><Button variant="ghost" href="/">Find a stay</Button></div>
		{/if}
	</main>
	<div class="foot">
		<Footer />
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
	.shell {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
	}
	.messages {
		box-sizing: border-box;
		width: 100%;
		max-width: 720px;
		padding: 32px var(--bg-page-x) 64px;
	}
	.serif {
		margin: 0 0 24px;
		font-family: var(--bg-serif);
		font-size: clamp(40px, 6vw, 64px);
		font-weight: 400;
		letter-spacing: -0.03em;
		line-height: 1;
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 12px 14px;
		border-radius: 18px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		color: inherit;
		text-decoration: none;
	}
	.row:hover {
		background: var(--bg-sunken);
	}
	.row:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.top {
		display: flex;
		justify-content: space-between;
		gap: 8px;
	}
	.name {
		overflow: hidden;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.when,
	.stay {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.stay,
	.preview {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.preview {
		color: var(--bg-ink-2);
		font-size: 15px;
	}
	.unread .preview,
	.unread .when {
		color: var(--bg-ink);
		font-weight: 600;
	}
	.badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 22px;
		height: 22px;
		padding: 0 6px;
		box-sizing: border-box;
		border-radius: 999px;
		background: var(--bg-accent);
		color: var(--bg-ground);
		font-size: 12px;
		font-weight: 600;
	}
	.more {
		display: flex;
		justify-content: center;
		margin-top: 16px;
	}
	.foot {
		box-sizing: border-box;
		width: 100%;
		padding: 0 var(--bg-page-x) 16px;
	}
	@media (max-width: 720px) {
		.foot {
			padding: 0;
		}
	}
</style>
