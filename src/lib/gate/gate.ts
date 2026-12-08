import { pages } from '#lib/content/legal.ts';
import { SSO_CALLBACK_PATH } from '#lib/auth/paths.ts';

export const EARLY_ACCESS_PATH = '/early-access';
export const OAUTH_CONSENT_PATH = '/oauth/consent';

export const PLAY_PATH = '/play';

export function isPlayPath(pathname: string): boolean {
	return pathname === PLAY_PATH || /^\/play\/rooms(?:\/[A-Z0-9]+(?:\/result)?)?$/.test(pathname);
}

const OPEN_SETTING = 'off';
const LISTING_PATH = /^\/stays\/[^/]+$/;

export function isGateOn(options: { dev: boolean; password: string; setting: string }): boolean {
	if (options.setting.trim().toLowerCase() === OPEN_SETTING) return false;
	return !options.dev || options.password !== '';
}

export function isOpenWhileLocked(pathname: string): boolean {
	return (
		pathname === EARLY_ACCESS_PATH ||
		pathname === SSO_CALLBACK_PATH ||
		pathname === OAUTH_CONSENT_PATH ||
		isPlayPath(pathname) ||
		pages[pathname.slice(1)]?.legal === true
	);
}

export function isShareableWhileLocked(pathname: string): boolean {
	return LISTING_PATH.test(pathname);
}

export function isLinkOffered(path: string, closed: boolean): boolean {
	return !closed || isOpenWhileLocked(path);
}
