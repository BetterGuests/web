<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import { isSignedIn } from '#lib/api/api.ts';
	import {
		getConversation,
		listMessages,
		markRead,
		parseMessage,
		sendMessage,
		type ChatMessage,
		type Conversation
	} from '#lib/api/messages.ts';
	import { isRecord } from '#lib/api/json.ts';
	import { subscribeRealtime, realtime } from '#lib/api/realtime.svelte.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { Button, TopBar } from '#lib/brand/index.ts';
	import { clockTime, dayLabel, sameDay } from '../messageTime.ts';

	type Phase = 'loading' | 'auth' | 'ready' | 'error';

	const MAX_BODY = 4000;
	const NEAR_BOTTOM_PX = 120;

	const conversationId = $derived(page.params.conversationId ?? '');

	let phase = $state<Phase>('loading');
	let conversation = $state<Conversation | null>(null);
	let messages = $state<ChatMessage[]>([]);
	let hasMore = $state(false);
	let loadingEarlier = $state(false);
	let draft = $state('');
	let sending = $state(false);
	let sendError = $state('');
	let scroller = $state<HTMLDivElement>();

	const canSend = $derived(draft.trim().length > 0 && draft.length <= MAX_BODY && !sending);

	function nearBottom(): boolean {
		if (!scroller) return true;
		return scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < NEAR_BOTTOM_PX;
	}

	async function scrollToBottom() {
		await tick();
		scroller?.scrollTo({ top: scroller.scrollHeight });
	}

	function mergeIncoming(incoming: ChatMessage[]): boolean {
		const known = new Set(messages.map((message) => message.id));
		const fresh = incoming.filter((message) => !known.has(message.id));
		if (fresh.length === 0) return false;
		messages = [...messages, ...fresh].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
		return true;
	}

	async function acknowledge() {
		try {
			await markRead(conversationId);
		} catch {
			return;
		}
	}

	async function load() {
		phase = 'loading';
		if (!(await isSignedIn()) && !(await requestSignIn())) {
			phase = 'auth';
			return;
		}
		try {
			const [summary, latest] = await Promise.all([
				getConversation(conversationId),
				listMessages(conversationId)
			]);
			conversation = summary;
			messages = latest.messages;
			hasMore = latest.hasMore;
			phase = 'ready';
			await scrollToBottom();
			void acknowledge();
		} catch {
			phase = 'error';
		}
	}

	async function catchUp() {
		try {
			const latest = await listMessages(conversationId);
			const stick = nearBottom();
			if (mergeIncoming(latest.messages) && stick) await scrollToBottom();
		} catch {
			return;
		}
	}

	async function loadEarlier() {
		const oldest = messages[0];
		if (!oldest || loadingEarlier) return;
		loadingEarlier = true;
		const previousHeight = scroller?.scrollHeight ?? 0;
		try {
			const earlier = await listMessages(conversationId, oldest.createdAt);
			mergeIncoming(earlier.messages);
			hasMore = earlier.hasMore;
			await tick();
			if (scroller) scroller.scrollTop += scroller.scrollHeight - previousHeight;
		} finally {
			loadingEarlier = false;
		}
	}

	async function send(event?: SubmitEvent) {
		event?.preventDefault();
		if (!canSend) return;
		sending = true;
		sendError = '';
		try {
			const sent = await sendMessage(conversationId, draft);
			mergeIncoming([sent]);
			draft = '';
			await scrollToBottom();
		} catch {
			sendError = 'That did not send. Your message is still here. Try again.';
		} finally {
			sending = false;
		}
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
			event.preventDefault();
			void send();
		}
	}

	async function onFrame(type: string, data: unknown) {
		if (type === 'ready') {
			if (phase === 'ready') await catchUp();
			return;
		}
		if (type !== 'message' || !isRecord(data) || data.conversation_id !== conversationId) return;
		const incoming = parseMessage(data.message);
		const stick = nearBottom();
		if (mergeIncoming([incoming])) {
			if (stick) await scrollToBottom();
			if (conversation && incoming.senderRole !== conversation.role) void acknowledge();
		}
	}

	onMount(() => {
		void load();
		return subscribeRealtime((frame) => {
			void onFrame(frame.type, frame.data);
		});
	});
</script>

<svelte:head>
	<title>{conversation?.counterpartyName ?? 'Conversation'} · Messages · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="screen">
	<TopBar backHref="/messages" title={conversation?.counterpartyName ?? ''} />

	{#if phase === 'loading'}
		<p class="status" role="status">Loading your conversation…</p>
	{:else if phase === 'auth'}
		<div class="status">
			<p>Log in to read this conversation.</p>
			<Button onclick={load}>Log in or sign up</Button>
		</div>
	{:else if phase === 'error'}
		<div class="status" role="alert">
			<p>We could not open this conversation.</p>
			<Button onclick={load}>Try again</Button>
		</div>
	{:else if conversation}
		<p class="about">{conversation.listingTitle}</p>
		{#if !realtime.connected}
			<p class="offline" role="status">Reconnecting. New messages may be a moment late.</p>
		{/if}
		<div class="scroll" bind:this={scroller}>
			{#if hasMore}
				<div class="earlier">
					<Button variant="ghost" size="sm" loading={loadingEarlier} onclick={loadEarlier}>
						Load earlier messages
					</Button>
				</div>
			{/if}
			{#if messages.length === 0}
				<p class="empty">No messages yet. Say hello to {conversation.counterpartyName}.</p>
			{/if}
			<ol class="thread" aria-live="polite" aria-label="Messages">
				{#each messages as message, index (message.id)}
					{#if index === 0 || !sameDay(messages[index - 1]?.createdAt ?? '', message.createdAt)}
						<li class="day" aria-hidden="true">{dayLabel(message.createdAt)}</li>
					{/if}
					<li class="bubble" class:mine={message.senderRole === conversation.role}>
						<p>{message.body}</p>
						<time datetime={message.createdAt}>{clockTime(message.createdAt)}</time>
					</li>
				{/each}
			</ol>
		</div>
		<form class="composer" onsubmit={send}>
			{#if sendError}<p class="error" role="alert">{sendError}</p>{/if}
			<div class="entry">
				<textarea
					bind:value={draft}
					onkeydown={onKeydown}
					rows="1"
					maxlength={MAX_BODY}
					placeholder="Write a message"
					aria-label="Message to {conversation.counterpartyName}"></textarea>
				<Button type="submit" loading={sending} disabled={!canSend}>Send</Button>
			</div>
		</form>
	{/if}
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
		box-sizing: border-box;
		width: 100%;
		max-width: 720px;
		height: 100dvh;
		margin: 0 auto;
		padding: 8px 20px 0;
	}
	.status {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		margin-top: 48px;
		color: var(--bg-ink-2);
		text-align: center;
	}
	.about,
	.offline {
		margin: 0 0 8px;
		color: var(--bg-ink-2);
		font-size: 13px;
		text-align: center;
	}
	.offline {
		color: var(--bg-error);
	}
	.scroll {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overflow-x: hidden;
		overscroll-behavior: contain;
	}
	.earlier {
		display: flex;
		justify-content: center;
		padding: 8px 0;
	}
	.empty {
		margin: 32px 0;
		color: var(--bg-ink-2);
		text-align: center;
	}
	.thread {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 0;
		padding: 8px 0 12px;
		list-style: none;
	}
	.day {
		align-self: center;
		margin: 12px 0 4px;
		color: var(--bg-ink-2);
		font-size: 12px;
	}
	.bubble {
		align-self: flex-start;
		max-width: 80%;
		padding: 10px 14px;
		border-radius: 18px 18px 18px 6px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.bubble.mine {
		align-self: flex-end;
		border-radius: 18px 18px 6px 18px;
		background: var(--bg-ink);
		color: var(--bg-ground);
	}
	.bubble p {
		margin: 0;
		font-size: 15px;
		line-height: 1.4;
		overflow-wrap: anywhere;
		white-space: pre-wrap;
	}
	.bubble time {
		display: block;
		margin-top: 4px;
		font-size: 11px;
		opacity: 0.65;
	}
	.composer {
		padding: 10px 0 max(14px, env(safe-area-inset-bottom));
		background: var(--bg-ground);
	}
	.entry {
		display: flex;
		align-items: flex-end;
		gap: 8px;
	}
	textarea {
		flex: 1;
		box-sizing: border-box;
		max-height: 140px;
		min-height: 44px;
		padding: 11px 14px;
		border: 0;
		border-radius: 22px;
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		resize: none;
		field-sizing: content;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	.error {
		margin: 0 0 6px;
		color: var(--bg-error);
		font-size: 13px;
	}
</style>
