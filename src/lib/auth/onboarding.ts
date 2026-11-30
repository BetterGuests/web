import { getVerificationStatus } from '#lib/api/verificationStatus.ts';
import type { NamedUser, OnboardingOptions, OnboardingStep } from '#lib/auth/types.ts';

export function needsName(user: NamedUser | null | undefined): boolean {
	return !(user?.firstName ?? '').trim() || !(user?.lastName ?? '').trim();
}

export async function nextOnboardingStep(
	user: NamedUser | null | undefined,
	{ requireId = false }: OnboardingOptions = {}
): Promise<OnboardingStep | null> {
	if (needsName(user)) return 'name';
	if (!requireId) return null;
	try {
		const { verified } = await getVerificationStatus();
		return verified ? null : 'id';
	} catch {
		return 'id';
	}
}
