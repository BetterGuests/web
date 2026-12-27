import { normalizeEmail } from '#lib/auth/contact.ts';
import { describeError } from '#lib/auth/errors.ts';
import { launchEmailOf } from '#lib/auth/launchList.ts';
import { returnPath } from '#lib/auth/paths.ts';
import type { Clerk } from '#lib/auth/types.ts';
import { showBanner } from '#lib/notifications/banners.svelte.ts';
import { showToast } from '#lib/ui/toast.svelte.ts';

const VISIBLE_MS = 15000;

export function announceSignedIn(clerk: Clerk, attemptedEmail = ''): void {
	const current = launchEmailOf(clerk.user);
	if (current && current === normalizeEmail(attemptedEmail)) return;
	const redirectUrl = returnPath(null);
	showBanner({
		title: 'You’re already signed in',
		body: `Sign out${current ? ` of ${current}` : ''} to use another email.`,
		icon: '/icons/desk-bell.webp',
		ms: VISIBLE_MS,
		undoLabel: 'Sign out',
		undo: () => {
			clerk.signOut({ redirectUrl }).catch((error: unknown) => {
				showToast(describeError(error));
			});
		}
	});
}
