<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		listNotifications,
		markAllNotificationsRead,
		markNotificationRead
	} from '#lib/api/notifications.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { applyInbox } from '#lib/notifications/notificationState.svelte.ts';
	import { notificationPath } from '#lib/trips/trips.ts';
	import type { TripNotification } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';
	import { clockTime, dayLabel } from '../../routes/messages/messageTime.ts';

	interface Props {
		onopen?: () => void;
	}

	let { onopen }: Props = $props();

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

	async function open(item: TripNotification) {
		if (!item.read) await markNotificationRead(item.id).catch(() => undefined);
		onopen?.();
		await goto(resolve(notificationPath(item)));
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
	<div class="bg-state-fill" aria-busy="true">
		<Skeleton height="120px" radius="var(--bg-radius-card)" />
	</div>
{:else if phase === 'error'}
	<ProblemScreen error={failure} onretry={load} />
{:else if items.length === 0}
	<ProfileEmpty image="/icons/desk-bell.webp" title="Nothing new" />
{:else}
	<ul>
		{#each items as item (item.id)}
			<li>
				<button type="button" class:unread={!item.read} onclick={() => open(item)}>
					<strong>{item.title}</strong>
					<span>{item.body}</span>
					<time datetime={item.createdAt}>
						{dayLabel(item.createdAt)} · {clockTime(item.createdAt)}
					</time>
					{#if !item.read}<span class="hidden">Unread</span>{/if}
				</button>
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
	button {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
		padding: 16px 36px 16px 16px;
		border: 0;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		overflow-wrap: anywhere;
		cursor: pointer;
	}
	button.unread::after {
		content: '';
		position: absolute;
		top: 22px;
		right: 16px;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--bg-bubble-sent);
	}
	button:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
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
