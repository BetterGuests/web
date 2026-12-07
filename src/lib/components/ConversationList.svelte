<script lang="ts">
	import type { Snippet } from 'svelte';
	import { MediaQuery, SvelteMap, SvelteSet } from 'svelte/reactivity';
	import { slide } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { deleteConversation, pinConversation, type Conversation } from '#lib/api/messages.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import ConversationMenu from '#lib/components/ConversationMenu.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import StayFace from '#lib/components/StayFace.svelte';
	import { Avatar } from '#lib/brand/index.ts';
	import { stayCover } from '#lib/messages/stayCovers.svelte.ts';
	import { groupByListing, stayLine } from '#lib/messages/stayGroups.ts';
	import { prefersReducedMotion } from '#lib/ui/motion.ts';
	import { shortTime } from '../../routes/messages/messageTime.ts';

	const LONG_PRESS_MS = 500;
	const PRESS_SLOP_PX = 10;
	const phone = new MediaQuery('max-width: 720px');

	interface Props {
		conversations: readonly Conversation[];
		activeId?: string;
		flat?: boolean;
		empty?: Snippet;
		onchange?: () => void | Promise<void>;
	}

	let { conversations, activeId, flat = false, empty, onchange }: Props = $props();

	interface OpenMenu {
		readonly conversation: Conversation;
		readonly x: number;
		readonly y: number;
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

	function openMenu(conversation: Conversation, x: number, y: number) {
		menu = { conversation, x, y };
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
				status === 409 && message ? message : 'That conversation was not deleted. Try again.';
		} finally {
			deleting = false;
		}
	}
</script>

{#snippet row(conversation: Conversation, grouped: boolean)}
	{@const unread = conversation.unreadCount > 0 && conversation.id !== activeId}
	<li class="item" class:grouped class:deletable={conversation.canDelete}>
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
			{#if grouped}
				<Avatar
					name={conversation.counterpartyName}
					src={conversation.counterpartyAvatarUrl}
					size="md"
				/>
			{:else}
				<StayFace {conversation} />
			{/if}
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
				{#if !grouped}
					<span class="stay">{conversation.listingTitle}</span>
				{/if}
				<span class="stay">{stayLine(conversation.stay)}</span>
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
			</span>
		</a>
		{#if conversation.canDelete}
			<button
				type="button"
				class="discard"
				aria-label="Delete conversation with {conversation.counterpartyName}"
				title="Delete conversation"
				onclick={() => {
					askToDelete(conversation);
				}}
			>
				<Icon name="trash" size={18} />
			</button>
		{/if}
	</li>
{/snippet}

{#snippet rows(shown: readonly Conversation[])}
	<ul class="list">
		{#each shown as conversation (conversation.id)}
			{@render row(conversation, flat)}
		{/each}
	</ul>
{/snippet}

{#snippet listings(shown: readonly Conversation[])}
	{#each groupByListing(shown) as group (group.listingId)}
		{@const cover = stayCover(group.listingId)}
		<section class="listing" aria-labelledby="listing-{group.listingId}">
			<h3 class="listing-head" id="listing-{group.listingId}">
				<a href={resolve('/stays/[id]', { id: group.listingId })}>
					{#if cover}
						<img src={cover.url} alt="" draggable="false" />
					{/if}
					<span class="listing-title">{group.listingTitle}</span>
				</a>
				{#if group.hosting}
					<span class="mine">Your listing</span>
				{/if}
			</h3>
			<ul class="list">
				{#each group.conversations as conversation (conversation.id)}
					{@render row(conversation, true)}
				{/each}
			</ul>
		</section>
	{/each}
{/snippet}

<div class="lists">
	{#if pinned.length > 0 || current.length > 0}
		<div class="groups">
			{#if phone.current || flat}
				{@render rows([...pinned, ...current])}
			{:else}
				{#if pinned.length > 0}
					{@render rows(pinned)}
				{/if}
				{@render listings(current)}
			{/if}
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
					class="groups"
					transition:slide={{ duration: prefersReducedMotion() ? 0 : 220 }}
				>
					{#if phone.current || flat}
						{@render rows(hidden)}
					{:else}
						{@render listings(hidden)}
					{/if}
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
	.groups,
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
		margin: 0 -6px;
		padding: 0;
		list-style: none;
	}
	.item {
		--face-width: 60px;
		position: relative;
	}
	.item.grouped {
		--face-width: 56px;
	}
	.item::after {
		content: '';
		position: absolute;
		right: 6px;
		bottom: 0;
		left: calc(var(--face-width) + 20px);
		border-bottom: 1px solid var(--bg-hairline);
	}
	.row {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 8px 6px;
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
	.top {
		display: flex;
		justify-content: space-between;
		gap: 8px;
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
	.discard {
		position: absolute;
		top: 50%;
		right: 10px;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		color: var(--bg-ink-2);
		cursor: pointer;
		opacity: 0;
		transform: translateY(-50%);
		transition:
			opacity var(--bg-hover-time) var(--bg-hover-ease),
			color var(--bg-hover-time) var(--bg-hover-ease),
			background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.item:hover .discard,
	.item:focus-within .discard {
		opacity: 1;
	}
	.discard:hover,
	.discard:focus-visible {
		background: color-mix(in srgb, var(--bg-error) 14%, var(--bg-card));
		color: var(--bg-error);
	}
	.discard:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: none) {
		.discard {
			display: none;
		}
	}
	.toggle {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		padding: 10px 8px;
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
	.hidden .groups {
		padding-top: 8px;
	}
	.groups {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.listing {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.listing-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-width: 0;
		margin: 0;
		font-size: 15px;
		font-weight: 600;
	}
	.listing-head a {
		display: flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
		border-radius: 10px;
		color: var(--bg-ink);
		text-decoration: none;
	}
	.listing-head a:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.listing-head img {
		flex: none;
		width: 36px;
		height: 36px;
		border-radius: 10px;
		object-fit: cover;
		background: var(--bg-sunken);
	}
	.listing-title {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.mine {
		flex: none;
		color: var(--bg-ink-2);
		font-size: 13px;
		font-weight: 400;
	}
	@media (prefers-reduced-motion: reduce) {
		.chevron {
			transition: none;
		}
	}
</style>
