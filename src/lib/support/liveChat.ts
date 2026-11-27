import type { LiveChatConfig, TawkApi } from '#lib/support/types.ts';

declare global {
	interface Window {
		Tawk_API?: TawkApi;
		Tawk_LoadStart?: Date;
	}
}

let loading: Promise<void> | null = null;

function load({ propertyId, widgetId }: LiveChatConfig): Promise<void> {
	return new Promise((done, fail) => {
		const api: TawkApi = (window.Tawk_API ??= {});
		window.Tawk_LoadStart = new Date();
		api.onLoad = () => {
			done();
		};
		const script = document.createElement('script');
		script.async = true;
		script.src = `https://embed.tawk.to/${propertyId}/${widgetId}`;
		script.setAttribute('crossorigin', '*');
		script.onerror = () => {
			script.remove();
			loading = null;
			fail(new Error('Live chat did not load'));
		};
		document.head.append(script);
	});
}

export async function openLiveChat(config: LiveChatConfig): Promise<void> {
	loading ??= load(config);
	await loading;
	window.Tawk_API?.maximize?.();
}
