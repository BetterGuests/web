<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { listConversations, type Conversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import ConversationList from '#lib/components/ConversationList.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import SiteBar from '#lib/components/SiteBar.svelte';

	type Phase = 'loading' | 'ready' | 'error';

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
		<h1 class="heading">Messages</h1>
		{#if phase === 'loading'}
			<div class="list" aria-busy="true">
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
			/>
		{:else}
			<ConversationList {conversations} />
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
		padding: 32px var(--bg-page-x) 64px;
	}
	.heading {
		margin: 0 0 24px;
		font-family: var(--bg-sans);
		font-size: clamp(24px, 3vw, 32px);
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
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
	.list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		max-width: 720px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
