import { readArray, readField, readString } from '#lib/api/json.ts';
import type { CodeError } from '#lib/auth/types.ts';

export function authError(code: string): CodeError {
	return Object.assign(new Error(code), { code });
}

export function clerkFailure(message: string): Error {
	return Object.assign(new Error(message), { errors: [{ longMessage: message }] });
}

export function clerkMessage(error: unknown, fallback: string): string {
	const first = readArray(error, 'errors')[0];
	return readString(first, 'longMessage') || readString(first, 'message') || fallback;
}

export function errorCode(error: unknown): string | undefined {
	const nested = readField(readArray(error, 'errors')[0], 'code');
	const code = nested ?? readField(error, 'code');
	return typeof code === 'string' ? code : undefined;
}

export function isAlreadySignedIn(error: unknown): boolean {
	return errorCode(error) === 'session_exists';
}

const ERROR_COPY = {
	form_code_incorrect: 'Wrong code. Try again.',
	verification_failed: 'Wrong code. Try again.',
	verification_expired: 'Code expired. Send a new one.',
	too_many_requests: 'Too many tries. Wait a minute, then try again.',
	rate_limit_exceeded: 'Too many tries. Wait a minute, then try again.',
	network_error: 'Check your connection and try again.',
	form_param_format_invalid: 'Check it and try again.',
	form_identifier_exists: 'Already in use. Try signing in.',
	captcha_invalid: 'Human check failed. Try again.',
	captcha_failed: 'Human check failed. Try again.',
	captcha_unavailable: 'Human check failed. Try again.',
	identifier_not_supported: 'Cannot send a code to that. Try another sign-in method.',
	extra_step_required: 'This account needs a step that is not supported yet. Contact support.',
	sign_up_incomplete: 'Account setup is incomplete. Contact support.',
	oauth_failed: 'Sign-in failed. Try again or use your email.',
	external_account_not_found: 'No account for that login. Try your email.',
	external_account_exists: 'Login already linked. Try signing in.'
};

const FALLBACK_COPY = 'Something went wrong. Try again.';

function hasCopy(code: string): code is keyof typeof ERROR_COPY {
	return code in ERROR_COPY;
}

export function describeError(error: unknown): string {
	const code = errorCode(error);
	if (code && hasCopy(code)) return ERROR_COPY[code];
	if (error instanceof TypeError) return ERROR_COPY.network_error;
	return clerkMessage(error, FALLBACK_COPY);
}
