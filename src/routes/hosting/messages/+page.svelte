<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { listConversations, type Conversation } from '#lib/api/messages.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { Skeleton } from '#lib/brand/index.ts';
	import ConversationList from '#lib/components/ConversationList.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';

	type Phase = 'loading' | 'ready' | 'error';

	let phase = $state<Phase>('loading');
	let conversations = $state<Conversation[]>([]);

	const fromGuests = $derived(conversations.filter((conversation) => conversation.role === 'host'));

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

<DashboardPage title="Messages">
	{#if phase === 'loading'}
		<div class="bg-state-fill" aria-busy="true"><Skeleton height="72px" radius="18px" /></div>
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else if fromGuests.length === 0}
		<ProfileEmpty
			image="/icons/guests.png"
			title="No guest messages yet"
			message="Conversations with your guests will show up here."
		/>
	{:else}
		<ConversationList conversations={fromGuests} onchange={refreshQuietly} />
	{/if}
</DashboardPage>
