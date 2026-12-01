import { getVerificationStatus } from '#lib/api/verificationStatus.ts';

export type VerifyPhase = 'loading' | 'error' | 'none' | 'review' | 'failed' | 'stale' | 'verified';

export const verification: { phase: VerifyPhase; error: string; userId: string } = $state({
	phase: 'loading',
	error: '',
	userId: ''
});

let latestRequest = 0;

export async function loadVerification(): Promise<void> {
	const request = ++latestRequest;
	verification.phase = 'loading';
	verification.error = '';
	try {
		const { status, verified } = await getVerificationStatus();
		if (request !== latestRequest) return;
		if (verified || status === 'completed') verification.phase = 'verified';
		else if (status === 'pending' || status === 'needs_review') verification.phase = 'review';
		else if (status === 'stale') verification.phase = 'stale';
		else if (status === 'failed' || status === 'declined' || status === 'expired')
			verification.phase = 'failed';
		else verification.phase = 'none';
	} catch (error) {
		if (request !== latestRequest) return;
		verification.error =
			error instanceof Error ? error.message : 'We could not check your verification.';
		verification.phase = 'error';
	}
}

export function loadVerificationFor(userId: string): void {
	if (verification.userId === userId) return;
	verification.userId = userId;
	void loadVerification();
}
