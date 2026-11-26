<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Conversation } from '#lib/api/messages.ts';
	import { Avatar } from '#lib/brand/index.ts';
	import { shortTime } from '../../routes/messages/messageTime.ts';

	interface Props {
		conversations: readonly Conversation[];
		activeId?: string;
	}

	let { conversations, activeId }: Props = $props();
</script>

<ul class="list">
	{#each conversations as conversation (conversation.id)}
		<li>
			<a
				class="row"
				class:unread={conversation.unreadCount > 0 && conversation.id !== activeId}
				class:active={conversation.id === activeId}
				aria-current={conversation.id === activeId ? 'page' : undefined}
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
				{#if conversation.unreadCount > 0 && conversation.id !== activeId}
					<span class="badge" aria-label="{conversation.unreadCount} unread">
						{conversation.unreadCount}
					</span>
				{/if}
			</a>
		</li>
	{/each}
</ul>

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		max-width: 720px;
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
	.row:hover,
	.row.active {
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
</style>
