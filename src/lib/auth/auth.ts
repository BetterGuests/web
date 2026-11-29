import { authError, errorCode } from '#lib/auth/errors.ts';
import { OAUTH_STRATEGIES } from '#lib/auth/providers.ts';
import { returnPath, SSO_CALLBACK_PATH } from '#lib/auth/paths.ts';
import type { Clerk, Provider, Verification } from '#lib/auth/types.ts';

export const CODE_LENGTH = 6;
export const RESEND_COOLDOWN_SECONDS = 30;
export const CODE_LIFETIME_MINUTES = 10;

const MS_PER_SECOND = 1000;

const EMAIL_STRATEGY = 'email_code';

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

async function sendSignInCode(signIn: SignIn): Promise<void> {
	const factor = signIn.supportedFirstFactors?.find(
		(candidate) => candidate.strategy === EMAIL_STRATEGY
	);
	if (!factor) throw authError('identifier_not_supported');
	await signIn.prepareFirstFactor({
		strategy: EMAIL_STRATEGY,
		emailAddressId: factor.emailAddressId
	});
}

async function sendSignUpCode(signUp: SignUp): Promise<void> {
	await signUp.prepareEmailAddressVerification({ strategy: EMAIL_STRATEGY });
}

async function startSignIn(clerk: Clerk, identifier: string): Promise<void> {
	const signIn = await requireClient(clerk).signIn.create({ identifier });
	await sendSignInCode(signIn);
}

async function startSignUp(clerk: Clerk, identifier: string): Promise<void> {
	const signUp = await requireClient(clerk).signUp.create({ emailAddress: identifier });
	await sendSignUpCode(signUp);
}

export async function startVerification(clerk: Clerk, identifier: string): Promise<Verification> {
	try {
		await startSignIn(clerk, identifier);
		return { flow: 'signIn', identifier };
	} catch (error) {
		if (errorCode(error) !== 'form_identifier_not_found') throw error;
	}
	await startSignUp(clerk, identifier);
	return { flow: 'signUp', identifier };
}

export async function resendCode(clerk: Clerk, verification: Verification): Promise<void> {
	const client = requireClient(clerk);
	if (verification.flow === 'signUp') {
		await sendSignUpCode(client.signUp);
		return;
	}
	await sendSignInCode(client.signIn);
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
	const { flow } = verification;
	const client = requireClient(clerk);
	if (flow === 'signIn') {
		const attempt = await client.signIn.attemptFirstFactor({
			strategy: EMAIL_STRATEGY,
			code
		});
		if (attempt.status === 'complete') {
			await activateSession(clerk, attempt.createdSessionId);
			return;
		}
		throw authError('extra_step_required');
	}
	const attempt = await client.signUp.attemptEmailAddressVerification({ code });
	if (attempt.status === 'complete') {
		await activateSession(clerk, attempt.createdSessionId);
		return;
	}
	throw authError('sign_up_incomplete');
}
