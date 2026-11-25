import { browserClerk } from '#lib/auth/clerk.ts';
import { clerkFailure, errorCode } from '#lib/auth/errors.ts';
import { OAUTH_STRATEGIES } from '#lib/auth/providers.ts';
import type { ClerkUser, ContactKind, ContactResource, Provider } from '#lib/auth/types.ts';

const REVERIFICATION_REQUIRED = 'session_reverification_required';

function topLayerHost(): HTMLDialogElement {
	const host = document.createElement('dialog');
	host.style.cssText =
		'border:0;padding:0;margin:0;max-width:none;max-height:none;width:100vw;height:100vh;background:transparent;overflow:visible';
	document.body.appendChild(host);
	host.showModal();
	return host;
}

function askToReverify(): Promise<boolean> {
	const clerk = browserClerk();
	if (!clerk) return Promise.resolve(false);
	const host = topLayerHost();
	return new Promise((resolve) => {
		const finish = (verified: boolean) => {
			host.close();
			host.remove();
			resolve(verified);
		};
		clerk.__internal_openReverification({
			getContainer: () => host,
			afterVerification: () => {
				finish(true);
			},
			afterVerificationCancelled: () => {
				finish(false);
			}
		});
	});
}

async function withReverification<T>(action: () => Promise<T>): Promise<T> {
	try {
		return await action();
	} catch (error) {
		if (errorCode(error) !== REVERIFICATION_REQUIRED) throw error;
		if (!(await askToReverify())) throw clerkFailure('We need to confirm it is you to add this.');
		return action();
	}
}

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
			? await withReverification(() => user.createEmailAddress({ email: identifier }))
			: await withReverification(() => user.createPhoneNumber({ phoneNumber: identifier })));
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
	const account = await withReverification(() =>
		user.createExternalAccount({
			strategy: OAUTH_STRATEGIES[provider],
			redirectUrl: returnTo
		})
	);
	const target = account.verification?.externalVerificationRedirectURL;
	if (!target) throw clerkFailure('We could not start that connection.');
	window.location.assign(target.href);
}
