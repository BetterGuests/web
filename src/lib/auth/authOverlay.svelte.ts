import { goto } from '$app/navigation';
import { isSignedIn, signedInNow } from '#lib/api/api.ts';
import { markAuthAttempt } from '#lib/auth/authCelebration.ts';
import { browserClerk } from '#lib/auth/clerk.ts';
import { nextOnboardingStep } from '#lib/auth/onboarding.ts';
import { isAuthPath, safeNextPath } from '#lib/auth/paths.ts';
import type { AuthOptions, AuthOverlayState } from '#lib/auth/types.ts';

export const authOverlay: AuthOverlayState = $state({
	isOpen: false,
	next: null,
	requireId: false,
	session: 0
});

let waiters: ((signedIn: boolean) => void)[] = [];

function settle(signedIn: boolean): void {
	const pending = waiters;
	waiters = [];
	for (const resolve of pending) resolve(signedIn);
}

function cleanNext(raw: string | null | undefined): string | null {
	const safe = safeNextPath(raw ?? null);
	if (!safe || isAuthPath(safe)) return null;
	return safe;
}

export function openAuth({ next, requireId = false }: AuthOptions = {}): void {
	if (!signedInNow()) markAuthAttempt();
	authOverlay.next = cleanNext(next);
	authOverlay.requireId = requireId;
	authOverlay.session += 1;
	authOverlay.isOpen = true;
}

export function closeAuth(): void {
	authOverlay.isOpen = false;
	authOverlay.next = null;
	authOverlay.requireId = false;
	settle(false);
}

export async function finishAuth(): Promise<void> {
	if (!authOverlay.isOpen) return;
	const next = authOverlay.next;
	authOverlay.isOpen = false;
	authOverlay.next = null;
	authOverlay.requireId = false;
	settle(true);
	// eslint-disable-next-line svelte/no-navigation-without-resolve
	if (next) await goto(next);
}

export function requestSignIn(options?: AuthOptions): Promise<boolean> {
	return new Promise((resolve) => {
		waiters.push(resolve);
		openAuth(options);
	});
}

export async function requireAccount(options?: Pick<AuthOptions, 'next'>): Promise<boolean> {
	if (await isSignedIn()) {
		const user = browserClerk()?.user;
		if (!(await nextOnboardingStep(user, { requireId: true }))) return true;
	}
	return requestSignIn({ ...options, requireId: true });
}

export function openAuthFromLink(event: MouseEvent): void {
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
	event.preventDefault();
	openAuth();
}
