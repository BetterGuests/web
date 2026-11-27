import { resolve } from '$app/paths';

export function isHostingInbox(pathname: string): boolean {
	const root = resolve('/hosting/messages');
	return pathname === root || pathname.startsWith(`${root}/`);
}

export function inboxHref(pathname: string): string {
	return isHostingInbox(pathname) ? resolve('/hosting/messages') : resolve('/messages');
}

export function threadHref(pathname: string, conversationId: string): string {
	return isHostingInbox(pathname)
		? resolve('/hosting/messages/[conversationId]', { conversationId })
		: resolve('/messages/[conversationId]', { conversationId });
}
