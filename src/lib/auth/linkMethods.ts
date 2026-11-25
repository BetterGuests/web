import { clerkFailure } from '#lib/auth/errors.ts';
import { OAUTH_STRATEGIES } from '#lib/auth/providers.ts';
import type { ClerkUser, ContactKind, ContactResource, Provider } from '#lib/auth/types.ts';

function isVerified(resource: ContactResource | undefined): boolean {
	return resource?.verification.status === 'verified';
}

function findExisting(
	user: ClerkUser,
	kind: ContactKind,
	identifier: string
): ContactResource | undefined {
	return kind === 'email'
		? user.emailAddresses.find((item) => item.emailAddress === identifier)
		: user.phoneNumbers.find((item) => item.phoneNumber === identifier);
}

async function prepareVerification(resource: ContactResource): Promise<void> {
	if ('emailAddress' in resource) await resource.prepareVerification({ strategy: 'email_code' });
	else await resource.prepareVerification();
}

export function isAlreadyLinked(user: ClerkUser, kind: ContactKind, identifier: string): boolean {
	if (isVerified(findExisting(user, kind, identifier))) return true;
	if (kind !== 'email') return false;
	return user.externalAccounts.some(
		(account) => account.emailAddress?.toLowerCase() === identifier.toLowerCase()
	);
}

export async function startAddContact(
	user: ClerkUser,
	kind: ContactKind,
	identifier: string
): Promise<ContactResource> {
	const existing = findExisting(user, kind, identifier);
	if (isVerified(existing)) {
		throw clerkFailure(`That ${kind} is already on your account.`);
	}
	const resource =
		existing ??
		(kind === 'email'
			? await user.createEmailAddress({ email: identifier })
			: await user.createPhoneNumber({ phoneNumber: identifier }));
	await prepareVerification(resource);
	return resource;
}

export async function resendAddContactCode(
	resource: ContactResource,
	_kind: ContactKind
): Promise<void> {
	await prepareVerification(resource);
}

export async function confirmAddContact(resource: ContactResource, code: string): Promise<void> {
	const result = await resource.attemptVerification({ code });
	const status = result.verification.status;
	if (status && status !== 'verified') {
		throw clerkFailure('That code is not right. Check it and try again.');
	}
}

export async function connectProvider(
	user: ClerkUser,
	provider: Provider,
	returnTo: string
): Promise<void> {
	const account = await user.createExternalAccount({
		strategy: OAUTH_STRATEGIES[provider],
		redirectUrl: returnTo
	});
	const target = account.verification?.externalVerificationRedirectURL;
	if (!target) throw clerkFailure('We could not start that connection.');
	window.location.assign(target.href);
}
