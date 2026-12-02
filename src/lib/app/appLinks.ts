const ANDROID_PACKAGE = 'com.betterguests.app';

// Numeric App Store id (the digits after "id" in the App Store URL).
// Leave empty until the iOS app is listed: the banner then stays hidden on iPhone.
const STORE: { iosAppId: string } = { iosAppId: '' };

export type MobilePlatform = 'ios' | 'android';

export function mobilePlatform(userAgent: string, maxTouchPoints = 0): MobilePlatform | null {
	if (/iP(hone|ad|od)/.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1))
		return 'ios';
	if (userAgent.includes('Android')) return 'android';
	return null;
}

export function appStoreUrl(platform: MobilePlatform): string | null {
	if (platform === 'android')
		return `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;
	return STORE.iosAppId ? `https://apps.apple.com/app/id${STORE.iosAppId}` : null;
}
