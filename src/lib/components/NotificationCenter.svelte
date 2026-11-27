<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk/client';
	import { isRecord, readOptionalString, readString } from '#lib/api/json.ts';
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
	import { bannerLook } from '#lib/notifications/bannerLook.ts';
	import { showBanner } from '#lib/notifications/banners.svelte.ts';
	import { notificationPath } from '#lib/trips/trips.ts';

	const ctx = useClerkContext();
	const userId = $derived(ctx.auth.userId);
	const acknowledged: string[] = [];

	async function announceActivity(data: unknown) {
		await refreshUnread();
		if (!isRecord(data)) return;
		const kind = readString(data, 'kind');
		const path = notificationPath({
			kind,
			bookingId: readString(data, 'booking_id'),
			role: readString(data, 'role') === 'team' ? 'team' : undefined
		});
		if (page.url.pathname === resolve(path)) return;
		const look = bannerLook(kind);
		showBanner({
			title: readString(data, 'title'),
			body: readOptionalString(data, 'body') ?? '',
			icon: look.icon,
			action: look.action,
			href: resolve(path)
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
		const look = bannerLook('message');
		showBanner({
			title: conversation.counterpartyName,
			body: message.body,
			icon: conversation.counterpartyAvatarUrl ?? look.icon,
			round: Boolean(conversation.counterpartyAvatarUrl),
			action: look.action,
			href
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
