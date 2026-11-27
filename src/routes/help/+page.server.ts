import { TAWK_PROPERTY_ID, TAWK_WIDGET_ID } from '$app/env/private';
import { liveChatConfig } from '#lib/support/liveChatConfig.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	liveChat: liveChatConfig(TAWK_PROPERTY_ID, TAWK_WIDGET_ID)
});
