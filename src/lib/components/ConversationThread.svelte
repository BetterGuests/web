<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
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
	import { Avatar, BrandLoader, Button } from '#lib/brand/index.ts';
	import { refreshMessages } from '#lib/notifications/notificationState.svelte.ts';
	import { clockTime, dayLabel, sameDay } from '../../routes/messages/messageTime.ts';
	import { endsRun } from '../../routes/messages/messageRuns.ts';

	type Phase = 'loading' | 'ready' | 'error';

	const MAX_BODY = 4000;
	const NEAR_BOTTOM_PX = 120;

	let { conversationId, onactivity }: { conversationId: string; onactivity: () => void } = $props();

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
			await refreshMessages();
			onactivity();
		} catch {
			return;
		}
	}

	let failure = $state<unknown>(null);

	async function load() {
		phase = 'loading';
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
		} catch (error) {
			failure = error;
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
			onactivity();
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
			const fromThem =
				incoming.senderRole !== 'system' && incoming.senderRole !== conversation?.role;
			if (fromThem) void acknowledge();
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

<section class="screen">
	<header class="head">
		<a class="back" href={resolve('/messages')} aria-label="Back to messages">
			<Icon name="back" size={22} />
		</a>
		{#if conversation}
			<div class="who">
				<Avatar
					name={conversation.counterpartyName}
					src={conversation.counterpartyAvatarUrl}
					size="sm"
				/>
				<h1>{conversation.counterpartyName}</h1>
				<p>{conversation.listingTitle}</p>
			</div>
		{/if}
	</header>

	{#if phase === 'loading'}
		<BrandLoader />
	{:else if phase === 'error'}
		<ProblemScreen error={failure} onretry={load} />
	{:else if conversation}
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
				<div class="empty">
					<img src="/icons/chat-bubble.webp" alt="" width="160" height="146" draggable="false" />
					<p>No messages yet. Say hello to {conversation.counterpartyName}.</p>
				</div>
			{/if}
			<ol class="thread column" aria-live="polite" aria-label="Messages">
				{#each messages as message, index (message.id)}
					{#if index === 0 || !sameDay(messages[index - 1]?.createdAt ?? '', message.createdAt)}
						<li class="day" aria-hidden="true">{dayLabel(message.createdAt)}</li>
					{/if}
					{#if message.senderRole === 'system'}
						<li class="update">
							<p>{message.body}</p>
							{#if message.bookingId}
								<a href={resolve('/trips/[id]', { id: message.bookingId })}>View stay</a>
							{/if}
							<time datetime={message.createdAt}>{clockTime(message.createdAt)}</time>
						</li>
					{:else}
						{@const mine = message.senderRole === conversation.role}
						<li class="line" class:mine>
							{#if !mine}
								<span class="face">
									{#if endsRun(messages, index)}
										<Avatar
											name={conversation.counterpartyName}
											src={conversation.counterpartyAvatarUrl}
											size="sm"
										/>
									{/if}
								</span>
							{/if}
							<div class="bubble">
								<p>{message.body}</p>
								<time datetime={message.createdAt}>{clockTime(message.createdAt)}</time>
							</div>
						</li>
					{/if}
				{/each}
			</ol>
		</div>
		<form class="composer column" onsubmit={send}>
			{#if sendError}<p class="error" role="alert">{sendError}</p>{/if}
			<div class="entry">
				<textarea
					bind:value={draft}
					onkeydown={onKeydown}
					rows="1"
					maxlength={MAX_BODY}
					placeholder="Write a message"
					aria-label="Message to {conversation.counterpartyName}"></textarea>
				<Button type="submit" size="md" loading={sending} disabled={!canSend}>Send</Button>
			</div>
		</form>
	{/if}
</section>

<style>
	.screen {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
	}
	.column,
	.earlier,
	.offline {
		box-sizing: border-box;
		width: 100%;
		max-width: 760px;
		margin-inline: auto;
		padding-inline: 20px;
	}
	.head {
		display: grid;
		grid-template-columns: 44px minmax(0, 1fr) 44px;
		align-items: start;
		gap: 8px;
		padding: 12px 16px 10px;
		box-shadow: 0 1px 0 var(--bg-hairline);
	}
	.back {
		display: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
		color: inherit;
	}
	.back:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.who {
		display: flex;
		grid-column: 2;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		min-width: 0;
		text-align: center;
	}
	h1,
	.who p {
		max-width: 100%;
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	h1 {
		margin-top: 4px;
		font-size: 18px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	.who p {
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.offline {
		margin-block: 8px 0;
		color: var(--bg-error);
		font-size: 13px;
		text-align: center;
	}
	.scroll {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow-y: auto;
		overflow-x: hidden;
		overscroll-behavior: contain;
	}
	.earlier {
		display: flex;
		justify-content: center;
		padding-block: 8px;
	}
	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		margin: auto;
		padding: 24px 20px;
		color: var(--bg-ink-2);
		text-align: center;
		text-wrap: pretty;
	}
	.empty img {
		width: 160px;
		height: auto;
		user-select: none;
	}
	.empty p {
		margin: 0;
	}
	.thread {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-block: 0;
		padding-block: 8px 12px;
		list-style: none;
	}
	.day {
		align-self: center;
		margin: 12px 0 4px;
		color: var(--bg-ink-2);
		font-size: 12px;
	}
	.line {
		display: flex;
		align-items: flex-end;
		gap: 8px;
	}
	.line.mine {
		justify-content: flex-end;
	}
	.face {
		display: flex;
		flex: 0 0 44px;
	}
	.bubble {
		max-width: 78%;
		padding: 10px 14px;
		border-radius: 18px 18px 18px 6px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.mine .bubble {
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
	.update {
		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: center;
		gap: 2px;
		max-width: 90%;
		margin: 6px 0;
		padding: 10px 16px;
		border-radius: 16px;
		background: var(--bg-sand);
		color: var(--bg-sand-ink);
		text-align: center;
	}
	.update p {
		margin: 0;
		font-size: 14px;
		overflow-wrap: anywhere;
	}
	.update a {
		color: inherit;
		font-size: 14px;
		font-weight: 600;
	}
	.update time {
		font-size: 11px;
		opacity: 0.75;
	}
	.composer {
		padding-block: 10px calc(32px + env(safe-area-inset-bottom));
	}
	.entry {
		display: flex;
		align-items: flex-end;
		gap: 8px;
	}
	textarea {
		flex: 1;
		box-sizing: border-box;
		min-width: 0;
		max-height: 140px;
		min-height: 48px;
		padding: 13px 18px;
		border: 0;
		border-radius: 24px;
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		line-height: 22px;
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
	@media (max-width: 960px) {
		.back {
			display: flex;
		}
	}
	@media (max-width: 720px) {
		.head {
			padding: max(10px, env(safe-area-inset-top)) 12px 8px;
		}
		.column,
		.earlier,
		.offline {
			padding-inline: 12px;
		}
		.composer {
			padding-block: 8px calc(18px + env(safe-area-inset-bottom));
		}
		.face {
			flex-basis: 36px;
		}
		.face :global(.bg-avatar) {
			width: 36px;
			height: 36px;
			font-size: 16px;
		}
	}
</style>
