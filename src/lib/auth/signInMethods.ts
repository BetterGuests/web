interface Verifiable {
	verification?: { status?: string | null } | null;
}

interface SignInMethods {
	emailAddresses: readonly Verifiable[];
	externalAccounts: readonly (Verifiable & { id: string })[];
}

function isVerified(method: Verifiable): boolean {
	return method.verification?.status === 'verified';
}

export function keepsAnotherWayIn(user: SignInMethods, removedAccountId: string): boolean {
	return (
		user.emailAddresses.some(isVerified) ||
		user.externalAccounts.some((account) => account.id !== removedAccountId && isVerified(account))
	);
}
