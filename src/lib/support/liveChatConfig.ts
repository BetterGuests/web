import type { LiveChatConfig } from '#lib/support/types.ts';

const TAWK_ID = /^[a-z0-9]+$/i;

export function liveChatConfig(propertyId: string, widgetId: string): LiveChatConfig | null {
	const config = { propertyId: propertyId.trim(), widgetId: widgetId.trim() };
	return TAWK_ID.test(config.propertyId) && TAWK_ID.test(config.widgetId) ? config : null;
}
