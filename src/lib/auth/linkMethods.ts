import { browserClerk } from '#lib/auth/clerk.ts';
import { clerkFailure, errorCode } from '#lib/auth/errors.ts';
import { OAUTH_STRATEGIES } from '#lib/auth/providers.ts';
import type { ClerkUser, EmailResource, Provider } from '#lib/auth/types.ts';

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

async function withReverification<T>(
	action: () => Promise<T>,
	cancelled = 'We need to confirm it is you to add this.'
): Promise<T> {
	try {
		return await action();
	} catch (error) {
		if (errorCode(error) !== REVERIFICATION_REQUIRED) throw error;
		if (!(await askToReverify())) throw clerkFailure(cancelled);
		return action();
	}
}

function isVerified(email: EmailResource | undefined): boolean {
	return email?.verification.status === 'verified';
}

function findExisting(user: ClerkUser, address: string): EmailResource | undefined {
	return user.emailAddresses.find((item) => item.emailAddress === address);
}

export function isAlreadyLinked(user: ClerkUser, address: string): boolean {
	if (isVerified(findExisting(user, address))) return true;
	return user.externalAccounts.some(
		(account) => account.emailAddress.toLowerCase() === address.toLowerCase()
	);
}

export async function sendAddEmailCode(email: EmailResource): Promise<void> {
	await email.prepareVerification({ strategy: 'email_code' });
}

export async function startAddEmail(user: ClerkUser, address: string): Promise<EmailResource> {
	const existing = findExisting(user, address);
	if (isVerified(existing)) {
		throw clerkFailure('That email is already on your account.');
	}
	const email =
		existing ?? (await withReverification(() => user.createEmailAddress({ email: address })));
	await sendAddEmailCode(email);
	return email;
}

export async function confirmAddEmail(email: EmailResource, code: string): Promise<void> {
	const result = await email.attemptVerification({ code });
	const status = result.verification.status;
	if (status && status !== 'verified') {
		throw clerkFailure('That code is not right. Check it and try again.');
	}
}

export async function disconnectProvider(user: ClerkUser, accountId: string): Promise<void> {
	const account = user.externalAccounts.find((item) => item.id === accountId);
	if (account) {
		await withReverification(
			() => account.destroy(),
			'We need to confirm it is you to disconnect this.'
		);
	}
	await user.reload();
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
