<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk/client';
	import { isRecord, readString } from '#lib/api/json.ts';
	import { parseMessage } from '#lib/api/messages.ts';
	import { markNotificationRead } from '#lib/api/notifications.ts';
	import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
	import { isFromCounterparty } from '#lib/notifications/badges.ts';
	import {
		clearActivity,
		notificationState,
		refreshMessages,
		refreshUnread
	} from '#lib/notifications/notificationState.svelte.ts';
	import { notificationPath } from '#lib/trips/trips.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const ctx = useClerkContext();
	const userId = $derived(ctx.auth.userId);
	const acknowledged: string[] = [];

	async function announceActivity(data: unknown) {
		await refreshUnread();
		if (!isRecord(data)) return;
		const path = notificationPath({
			kind: readString(data, 'kind'),
			bookingId: readString(data, 'booking_id'),
			role: readString(data, 'role') === 'team' ? 'team' : undefined
		});
		if (page.url.pathname === resolve(path)) return;
		showToast(readString(data, 'title'), {
			tone: 'info',
			badge: notificationState.unread,
			action: { label: 'View', href: resolve(path) }
		});
	}

	async function announceMessage(data: unknown) {
		const conversations = await refreshMessages();
		if (!isRecord(data)) return;
		const message = parseMessage(data.message);
		const conversation = conversations.find((item) => item.id === message.conversationId);
		if (!conversation || !isFromCounterparty(message.senderRole, conversation.role)) return;
		const href = resolve('/messages/[conversationId]', { conversationId: conversation.id });
		if (page.url.pathname === href) return;
		showToast(`New message from ${conversation.counterpartyName}`, {
			tone: 'info',
			badge: notificationState.messages,
			action: { label: 'View', href }
		});
	}

	async function acknowledgeVisited(pathname: string) {
		const visited = notificationState.items.filter(
			(item) =>
				!item.read &&
				!acknowledged.includes(item.id) &&
				resolve(notificationPath(item)) === pathname
		);
		if (visited.length === 0) return;
		acknowledged.push(...visited.map((item) => item.id));
		await Promise.allSettled(visited.map((item) => markNotificationRead(item.id)));
		await refreshUnread();
	}

	$effect(() => {
		void acknowledgeVisited(page.url.pathname);
	});

	$effect(() => {
		if (!userId) {
			untrack(clearActivity);
			return;
		}
		return subscribeRealtime((frame) => {
			if (frame.type === 'ready') {
				void refreshUnread();
				void refreshMessages();
			}
			if (frame.type === 'notification') void announceActivity(frame.data);
			if (frame.type === 'message') void announceMessage(frame.data);
		});
	});
</script>
