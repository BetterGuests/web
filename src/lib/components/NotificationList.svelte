<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { listNotifications, markAllNotificationsRead } from '#lib/api/notifications.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { Button } from '#lib/brand/index.ts';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { applyInbox } from '#lib/notifications/notificationState.svelte.ts';
	import type { TripNotification } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';
	import { clockTime, dayLabel } from '../../routes/messages/messageTime.ts';
	import NotificationsSkeleton from '#lib/components/skeletons/NotificationsSkeleton.svelte';

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let items = $state<TripNotification[]>([]);
	let failure = $state<unknown>(null);
	const hasUnread = $derived(phase === 'ready' && items.some((item) => !item.read));

	async function fetchInbox() {
		const inbox = await listNotifications();
		items = inbox.notifications;
		applyInbox(inbox);
		phase = 'ready';
	}

	export function refresh() {
		return fetchInbox();
	}

	async function load() {
		phase = 'loading';
		try {
			await fetchInbox();
		} catch (error) {
			failure = error;
			phase = 'error';
		}
	}

	async function readAll() {
		try {
			await markAllNotificationsRead();
			await fetchInbox();
		} catch (error) {
			showToast(toastMessage(error));
		}
	}

	onMount(() => {
		void load();
		return subscribeRealtime((frame) => {
			if (frame.type === 'notification') void fetchInbox().catch(() => undefined);
		});
	});
</script>

{#if hasUnread}
	<div class="toolbar">
		<Button variant="secondary" size="sm" onclick={readAll}>Mark all as read</Button>
	</div>
{/if}

{#if phase === 'loading'}
	<NotificationsSkeleton />
{:else if phase === 'error'}
	<ProblemScreen error={failure} onretry={load} />
{:else if items.length === 0}
	<ProfileEmpty
		image="/icons/desk-bell.webp"
		title="Nothing new"
		actionLabel="Find a stay"
		href="/"
	/>
{:else}
	<ul>
		{#each items as item (item.id)}
			<li>
				<article class:unread={!item.read}>
					<strong>{item.title}</strong>
					<span>{item.body}</span>
					<time datetime={item.createdAt}>
						{dayLabel(item.createdAt)} · {clockTime(item.createdAt)}
					</time>
					{#if !item.read}<span class="hidden">Unread</span>{/if}
				</article>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.toolbar {
		display: flex;
		justify-content: flex-end;
		margin-bottom: 12px;
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	article {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
		box-sizing: border-box;
		padding: 16px 36px 16px 16px;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		color: var(--bg-ink);
		text-align: left;
		overflow-wrap: anywhere;
	}
	article.unread::after {
		content: '';
		position: absolute;
		top: 22px;
		right: 16px;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--bg-bubble-sent);
	}
	span {
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.4;
	}
	time {
		color: var(--bg-ink-3);
		font-size: 13px;
	}
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
</style>
