import { authError, errorCode } from '#lib/auth/errors.ts';
import { OAUTH_STRATEGIES } from '#lib/auth/providers.ts';
import { returnPath, SSO_CALLBACK_PATH } from '#lib/auth/paths.ts';
import type { Clerk, ContactKind, Provider, Verification } from '#lib/auth/types.ts';

export const CODE_LENGTH = 6;
export const RESEND_COOLDOWN_SECONDS = 30;
export const CODE_LIFETIME_MINUTES = 10;

const MS_PER_SECOND = 1000;

const CODE_STRATEGIES = {
	email: 'email_code',
	phone: 'phone_code'
} as const;

type ClerkClient = NonNullable<Clerk['client']>;

export function cooldownSecondsLeft(readyAt: number, now: number): number {
	return Math.max(0, Math.ceil((readyAt - now) / MS_PER_SECOND));
}

function requireClient(clerk: Clerk): ClerkClient {
	const client = clerk.client;
	if (!client) throw new TypeError('Clerk client is not ready');
	return client;
}

export function startOAuth(clerk: Clerk, provider: Provider, destination: string): Promise<void> {
	const origin = window.location.origin;
	return requireClient(clerk).signIn.authenticateWithRedirect({
		strategy: OAUTH_STRATEGIES[provider],
		redirectUrl: `${origin}${SSO_CALLBACK_PATH}`,
		redirectUrlComplete: `${origin}${destination}`
	});
}

type SignIn = ClerkClient['signIn'];
type SignUp = ClerkClient['signUp'];

async function sendSignInCode(signIn: SignIn, kind: ContactKind): Promise<void> {
	const strategy = CODE_STRATEGIES[kind];
	const factor = signIn.supportedFirstFactors?.find((candidate) => candidate.strategy === strategy);
	if (!factor) throw authError('identifier_not_supported');
	if (factor.strategy === 'email_code') {
		await signIn.prepareFirstFactor({
			strategy: factor.strategy,
			emailAddressId: factor.emailAddressId
		});
	} else if (factor.strategy === 'phone_code') {
		await signIn.prepareFirstFactor({
			strategy: factor.strategy,
			phoneNumberId: factor.phoneNumberId
		});
	}
}

async function sendSignUpCode(signUp: SignUp, kind: ContactKind): Promise<void> {
	if (kind === 'email') await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
	else await signUp.preparePhoneNumberVerification({ strategy: 'phone_code' });
}

async function startSignIn(clerk: Clerk, kind: ContactKind, identifier: string): Promise<void> {
	const signIn = await requireClient(clerk).signIn.create({ identifier });
	await sendSignInCode(signIn, kind);
}

async function startSignUp(clerk: Clerk, kind: ContactKind, identifier: string): Promise<void> {
	const signUp = await requireClient(clerk).signUp.create(
		kind === 'email' ? { emailAddress: identifier } : { phoneNumber: identifier }
	);
	await sendSignUpCode(signUp, kind);
}

export async function startVerification(
	clerk: Clerk,
	kind: ContactKind,
	identifier: string
): Promise<Verification> {
	try {
		await startSignIn(clerk, kind, identifier);
		return { flow: 'signIn', kind, identifier };
	} catch (error) {
		if (errorCode(error) !== 'form_identifier_not_found') throw error;
	}
	await startSignUp(clerk, kind, identifier);
	return { flow: 'signUp', kind, identifier };
}

export async function resendCode(clerk: Clerk, verification: Verification): Promise<void> {
	const { flow, kind } = verification;
	const client = requireClient(clerk);
	if (flow === 'signUp') {
		await sendSignUpCode(client.signUp, kind);
		return;
	}
	await sendSignInCode(client.signIn, kind);
}

async function activateSession(clerk: Clerk, sessionId: string | null): Promise<void> {
	await clerk.setActive({
		session: sessionId,
		navigate: ({ decorateUrl }) => {
			const target = decorateUrl(returnPath(null));
			if (/^https?:/i.test(target) && !target.startsWith(window.location.origin)) {
				window.location.assign(target);
			}
			return Promise.resolve();
		}
	});
}

export async function submitCode(
	clerk: Clerk,
	verification: Verification,
	code: string
): Promise<void> {
	const { flow, kind } = verification;
	const client = requireClient(clerk);
	if (flow === 'signIn') {
		const attempt = await client.signIn.attemptFirstFactor({
			strategy: CODE_STRATEGIES[kind],
			code
		});
		if (attempt.status === 'complete') {
			await activateSession(clerk, attempt.createdSessionId);
			return;
		}
		throw authError('extra_step_required');
	}
	const attempt =
		kind === 'email'
			? await client.signUp.attemptEmailAddressVerification({ code })
			: await client.signUp.attemptPhoneNumberVerification({ code });
	if (attempt.status === 'complete') {
		await activateSession(clerk, attempt.createdSessionId);
		return;
	}
	throw authError('sign_up_incomplete');
}
