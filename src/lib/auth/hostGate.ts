import type { VerificationState } from '#lib/auth/types.ts';

export interface BackLink {
	href: string;
	label: string;
}

const HOSTING_PREFIX = '/hosting';
const ACCOUNT_PREFIX = '/account';

export function needsIdCheck({ verified, status }: VerificationState): boolean {
	return !verified && status !== 'stale';
}

export function idCheckPath(returnTo: string): string {
	return `/verify?next=${encodeURIComponent(returnTo)}`;
}

export function isHostingReturn(next: string | null): boolean {
	return next?.startsWith(`${HOSTING_PREFIX}/`) ?? false;
}

export function verifyBackLink(next: string, verified: boolean): BackLink {
	if (next.startsWith(ACCOUNT_PREFIX)) return { href: next, label: 'Back to my profile' };
	if (isHostingReturn(next)) {
		return verified
			? { href: next, label: 'Continue to your listing' }
			: { href: HOSTING_PREFIX, label: 'Back to hosting' };
	}
	return { href: next, label: 'Back to my trip' };
}
