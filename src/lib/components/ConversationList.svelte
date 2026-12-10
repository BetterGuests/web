<script lang="ts">
	import type { Snippet } from 'svelte';
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
	import { slide } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { deleteConversation, pinConversation, type Conversation } from '#lib/api/messages.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import ConversationMenu from '#lib/components/ConversationMenu.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { Skeleton } from '#lib/brand/index.ts';
	import StayFace from '#lib/components/StayFace.svelte';
	import { stayLine } from '#lib/messages/stayLine.ts';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';
	import { shortTime } from '../../routes/messages/messageTime.ts';

	const LONG_PRESS_MS = 500;
	const PRESS_SLOP_PX = 10;
	const MENU_GAP_PX = 4;

	interface Props {
		conversations: readonly Conversation[];
		activeId?: string;
		loading?: boolean;
		empty?: Snippet;
		onchange?: () => void | Promise<void>;
	}

	let { conversations, activeId, loading = false, empty, onchange }: Props = $props();

	interface OpenMenu {
		readonly conversation: Conversation;
		readonly x: number;
		readonly y: number;
		readonly align: 'start' | 'end';
	}

	const pinOverrides = new SvelteMap<string, boolean>();
	const removed = new SvelteSet<string>();

	let menu = $state<OpenMenu | null>(null);
	let pendingDelete = $state<Conversation | null>(null);
	let confirmingDelete = $state(false);
	let deleting = $state(false);
	let deleteError = $state('');
	let hiddenExpanded = $state<boolean | undefined>(undefined);
	let press: { timer: ReturnType<typeof setTimeout>; x: number; y: number } | null = null;
	let suppressClick = false;

	const visible = $derived(
		conversations
			.filter((conversation) => !removed.has(conversation.id))
			.map((conversation) => ({
				...conversation,
				pinned: pinOverrides.get(conversation.id) ?? conversation.pinned
			}))
	);
	const pinned = $derived(visible.filter((conversation) => conversation.pinned));
	const current = $derived(
		visible.filter((conversation) => !conversation.pinned && !conversation.stayEnded)
	);
	const hidden = $derived(
		visible.filter((conversation) => !conversation.pinned && conversation.stayEnded)
	);
	const showHidden = $derived(
		hiddenExpanded ?? hidden.some((conversation) => conversation.id === activeId)
	);

	function openMenu(
		conversation: Conversation,
		x: number,
		y: number,
		align: OpenMenu['align'] = 'start'
	) {
		menu = { conversation, x, y, align };
	}

	function onContextMenu(event: MouseEvent, conversation: Conversation) {
		event.preventDefault();
		openMenu(conversation, event.clientX, event.clientY);
	}

	function startPress(event: PointerEvent, conversation: Conversation) {
		if (event.pointerType !== 'touch') return;
		cancelPress();
		const { clientX: x, clientY: y } = event;
		press = {
			x,
			y,
			timer: setTimeout(() => {
				press = null;
				suppressClick = true;
				openMenu(conversation, x, y);
			}, LONG_PRESS_MS)
		};
	}

	function movePress(event: PointerEvent) {
		if (!press) return;
		if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > PRESS_SLOP_PX) cancelPress();
	}

	function cancelPress() {
		if (press) clearTimeout(press.timer);
		press = null;
	}

	function onRowClick(event: MouseEvent) {
		if (!suppressClick) return;
		suppressClick = false;
		event.preventDefault();
	}

	async function togglePin(conversation: Conversation) {
		const next = !conversation.pinned;
		pinOverrides.set(conversation.id, next);
		try {
			await pinConversation(conversation.id, next);
			if (onchange) {
				await onchange();
				pinOverrides.delete(conversation.id);
			}
		} catch {
			pinOverrides.set(conversation.id, !next);
		}
	}

	function askToDelete(conversation: Conversation) {
		pendingDelete = conversation;
		deleteError = '';
		confirmingDelete = true;
	}

	async function removeConversation() {
		const target = pendingDelete;
		if (!target) return;
		deleting = true;
		deleteError = '';
		try {
			await deleteConversation(target.id);
			removed.add(target.id);
			confirmingDelete = false;
			if (target.id === activeId) await goto(resolve('/messages'), { replace: true });
			if (onchange) {
				await onchange();
				removed.delete(target.id);
			}
		} catch (error) {
			const { status, message } = failureOf(error);
			deleteError =
				status === 409 && message
					? message
					: 'We couldn’t delete that conversation. Check your connection, then delete it again.';
		} finally {
			deleting = false;
		}
	}
</script>

{#snippet row(conversation: Conversation)}
	{@const unread = conversation.unreadCount > 0 && conversation.id !== activeId}
	<li class="item">
		<a
			class="row"
			class:unread
			class:active={conversation.id === activeId}
			aria-current={conversation.id === activeId ? 'page' : undefined}
			href={resolve('/messages/[conversationId]', { conversationId: conversation.id })}
			oncontextmenu={(event) => {
				onContextMenu(event, conversation);
			}}
			onpointerdown={(event) => {
				startPress(event, conversation);
			}}
			onpointermove={movePress}
			onpointerup={cancelPress}
			onpointercancel={cancelPress}
			onclick={onRowClick}
		>
			<StayFace {conversation} />
			<span class="text">
				<span class="top">
					<span class="name">
						{#if conversation.pinned}
							<span class="pinned" aria-label="Pinned"><Icon name="pin" size={14} /></span>
						{/if}
						{conversation.counterpartyName}
					</span>
					<span class="when">{shortTime(conversation.lastMessageAt)}</span>
				</span>
				<span class="latest">
					<span class="preview">
						{conversation.lastMessagePreview || 'No messages yet'}
					</span>
					{#if unread}
						<span class="badge" aria-label="{conversation.unreadCount} unread">
							{conversation.unreadCount}
						</span>
					{/if}
				</span>
				<span class="stay">{stayLine(conversation.stay, conversation.listingTitle)}</span>
			</span>
		</a>
		<button
			type="button"
			class="options"
			aria-label="Options for conversation with {conversation.counterpartyName}"
			aria-haspopup="menu"
			aria-expanded={menu?.conversation.id === conversation.id}
			onclick={(event) => {
				const box = event.currentTarget.getBoundingClientRect();
				openMenu(conversation, box.right, box.bottom + MENU_GAP_PX, 'end');
			}}
		>
			<Icon name="more" size={20} />
		</button>
	</li>
{/snippet}

{#snippet rows(shown: readonly Conversation[])}
	<ul class="list">
		{#each shown as conversation (conversation.id)}
			{@render row(conversation)}
		{/each}
	</ul>
{/snippet}

<div class="lists">
	{#if loading}
		<div class="group" aria-busy="true" aria-label="Loading conversations">
			<ul class="list">
				{#each [1, 2, 3, 4] as placeholder (placeholder)}
					<li class="row">
						<span class="art">
							<span class="art-cover">
								<Skeleton width="44px" height="44px" radius="10px" />
							</span>
							<span class="art-face">
								<Skeleton width="28px" height="28px" radius="50%" />
							</span>
						</span>
						<span class="text">
							<span class="name bar"><Skeleton width="35%" height="0.75em" /></span>
							<span class="preview bar"><Skeleton width="90%" height="0.75em" /></span>
							<span class="stay bar"><Skeleton width="65%" height="0.75em" /></span>
						</span>
					</li>
				{/each}
			</ul>
		</div>
	{:else if pinned.length > 0 || current.length > 0}
		<div class="group">
			{@render rows([...pinned, ...current])}
		</div>
	{:else if empty}
		<div class="vacant">
			{@render empty()}
		</div>
	{/if}

	{#if hidden.length > 0}
		<section class="hidden">
			<button
				type="button"
				class="toggle"
				aria-expanded={showHidden}
				aria-controls="hidden-conversations"
				onclick={() => {
					hiddenExpanded = !showHidden;
				}}
			>
				<span class="chevron" class:open={showHidden}><Icon name="chevron" size={16} /></span>
				<span class="toggle-title">Hidden · {hidden.length}</span>
			</button>
			{#if showHidden}
				<div
					id="hidden-conversations"
					class="group"
					transition:slide={{ duration: prefersReducedMotion() ? 0 : 220 }}
				>
					{@render rows(hidden)}
				</div>
			{/if}
		</section>
	{/if}
</div>

{#if menu}
	{@const target = menu.conversation}
	<ConversationMenu
		x={menu.x}
		y={menu.y}
		align={menu.align}
		pinned={target.pinned}
		canDelete={target.canDelete}
		onpin={() => void togglePin(target)}
		ondelete={() => {
			askToDelete(target);
		}}
		onclose={() => {
			menu = null;
		}}
	/>
{/if}

<ConfirmDelete
	bind:open={confirmingDelete}
	title="Delete this conversation?"
	message={`${pendingDelete?.counterpartyName ?? 'The other person'} keeps their copy. A new message brings it back without the old ones.`}
	busy={deleting}
	error={deleteError}
	onconfirm={() => void removeConversation()}
/>

<style>
	.lists {
		display: flex;
		flex: 0 0 auto;
		flex-direction: column;
		align-items: flex-start;
		justify-content: flex-start;
		gap: 16px;
	}
	.group,
	.hidden {
		width: 100%;
		max-width: 720px;
	}
	.vacant {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		justify-content: center;
	}
	.list {
		display: flex;
		flex-direction: column;
		margin: 0 -10px;
		padding: 0;
		list-style: none;
	}
	.item {
		position: relative;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 10px;
		border-radius: 14px;
		--row-surface: var(--bg-ground);
		color: inherit;
		text-decoration: none;
		-webkit-user-select: none;
		user-select: none;
		-webkit-touch-callout: none;
	}
	.row:hover,
	.row.active {
		--row-surface: var(--bg-sunken);
		background: var(--bg-sunken);
	}
	.row:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: -2px;
	}
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 1px;
		min-width: 0;
	}
	.name {
		display: flex;
		align-items: center;
		gap: 4px;
		overflow: hidden;
		font-weight: 600;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	.when {
		flex: none;
	}
	.pinned {
		display: inline-flex;
		flex: none;
		color: var(--bg-accent);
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
	.latest {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	.preview {
		min-width: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
	}
	.unread .preview,
	.unread .when {
		color: var(--bg-ink);
		font-weight: 600;
	}
	.bar {
		display: flex;
		align-items: center;
		height: 1lh;
	}
	.art {
		position: relative;
		flex: none;
		width: 52px;
		height: 52px;
	}
	.art-cover {
		display: flex;
	}
	.art-face {
		position: absolute;
		right: 0;
		bottom: 0;
		display: flex;
		border-radius: 50%;
		box-shadow: 0 0 0 2px var(--bg-ground);
	}
	.badge {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		min-width: 22px;
		height: 22px;
		padding: 0 6px;
		box-sizing: border-box;
		border-radius: 999px;
		background: var(--bg-bubble-sent);
		color: var(--bg-bubble-sent-ink);
		font-size: 12px;
		font-weight: 600;
	}
	.options {
		position: absolute;
		top: 5px;
		right: 10px;
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 1px solid transparent;
		border-radius: 50%;
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
		opacity: 0;
	}
	.item:hover .options,
	.item:has(:focus-visible) .options,
	.options[aria-expanded='true'] {
		opacity: 1;
	}
	.item:hover .when,
	.item:has(:focus-visible) .when,
	.item:has(.options[aria-expanded='true']) .when {
		visibility: hidden;
	}
	.options:hover,
	.options[aria-expanded='true'] {
		border-color: var(--bg-hairline);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.options:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: none) {
		.options {
			display: none;
		}
		.item:hover .when {
			visibility: visible;
		}
	}
	.toggle {
		display: flex;
		align-items: center;
		gap: 10px;
		width: calc(100% + 20px);
		margin: 0 -10px;
		padding: 10px;
		border: 0;
		border-radius: 14px;
		background: transparent;
		color: var(--bg-ink-2);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.toggle:hover {
		background: var(--bg-sunken);
	}
	.toggle:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.chevron {
		display: inline-flex;
		transition: transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.chevron.open {
		transform: rotate(90deg);
	}
	.toggle-title {
		color: var(--bg-ink);
		font-size: 15px;
		font-weight: 600;
	}
	.hidden .group {
		padding-top: 8px;
	}
	@media (prefers-reduced-motion: reduce) {
		.chevron {
			transition: none;
		}
	}
</style>
