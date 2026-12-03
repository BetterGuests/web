import type { VerificationState } from '#lib/auth/types.ts';

export interface BackLink {
	href: string;
	label: string;
}

const ONBOARDING_PREFIX = '/onboarding';
const ACCOUNT_PREFIX = '/account';

export function needsIdCheck({ verified }: VerificationState): boolean {
	return !verified;
}

export function idCheckPath(returnTo: string): string {
	return `/verify?next=${encodeURIComponent(returnTo)}`;
}

export function isOnboardingReturn(next: string | null): boolean {
	return next?.startsWith(`${ONBOARDING_PREFIX}/`) ?? false;
}

export function verifyBackLink(next: string, verified: boolean): BackLink {
	if (next.startsWith(ACCOUNT_PREFIX)) return { href: next, label: 'Back to my profile' };
	if (isOnboardingReturn(next)) {
		return verified
			? { href: next, label: 'Continue setup' }
			: { href: '/', label: 'Back to home' };
	}
	return { href: next, label: 'Back to my trip' };
}
