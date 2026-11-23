import { goto } from '$app/navigation';
import { isSignedIn } from '#lib/api.js';
import { nextOnboardingStep } from '#lib/onboarding.js';
import { safeNextPath } from '#lib/persona.js';

const AUTH_PATH_PREFIXES = ['/sign-in', '/sign-up'];

export const authOverlay = $state({
	isOpen: false,
	next: /** @type {string | null} */ (null),
	requireId: false,
	session: 0
});

/** @type {((signedIn: boolean) => void)[]} */
let waiters = [];

/**
 * @param {boolean} signedIn
 */
function settle(signedIn) {
	const pending = waiters;
	waiters = [];
	for (const resolve of pending) resolve(signedIn);
}

/**
 * @param {string | null | undefined} raw
 * @returns {string | null}
 */
function cleanNext(raw) {
	const safe = safeNextPath(raw ?? null);
	if (!safe || AUTH_PATH_PREFIXES.some((prefix) => safe.startsWith(prefix))) return null;
	return safe;
}

/**
 * @param {{ next?: string | null, requireId?: boolean }} [options]
 */
export function openAuth({ next, requireId = false } = {}) {
	authOverlay.next = cleanNext(next);
	authOverlay.requireId = requireId;
	authOverlay.session += 1;
	authOverlay.isOpen = true;
}

export function closeAuth() {
	authOverlay.isOpen = false;
	authOverlay.next = null;
	authOverlay.requireId = false;
	settle(false);
}

export async function finishAuth() {
	if (!authOverlay.isOpen) return;
	const next = authOverlay.next;
	authOverlay.isOpen = false;
	authOverlay.next = null;
	authOverlay.requireId = false;
	settle(true);
	// eslint-disable-next-line svelte/no-navigation-without-resolve
	if (next) await goto(next);
}

/**
 * @param {{ next?: string | null, requireId?: boolean }} [options]
 * @returns {Promise<boolean>}
 */
export function requestSignIn(options) {
	return new Promise((resolve) => {
		waiters.push(resolve);
		openAuth(options);
	});
}

/**
 * @param {{ next?: string | null }} [options]
 * @returns {Promise<boolean>}
 */
export async function requireAccount(options) {
	if (await isSignedIn()) {
		const user = /** @type {any} */ (window).Clerk?.user;
		if (!(await nextOnboardingStep(user, { requireId: true }))) return true;
	}
	return requestSignIn({ ...options, requireId: true });
}

/**
 * @param {MouseEvent} event
 */
export function openAuthFromLink(event) {
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
	event.preventDefault();
	openAuth();
}
