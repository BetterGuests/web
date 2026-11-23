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
	form_code_incorrect: 'That code is not right. Check it and try again.',
	verification_failed: 'That code is not right. Check it and try again.',
	verification_expired: 'That code has expired. Send a new one.',
	too_many_requests: 'Too many tries. Wait a minute, then try again.',
	rate_limit_exceeded: 'Too many tries. Wait a minute, then try again.',
	network_error: 'We could not reach BetterGuests. Check your connection and try again.',
	form_param_format_invalid: 'That does not look right. Check it and try again.',
	form_phone_number_invalid: 'That phone number does not look right. Check it and try again.',
	form_identifier_exists: 'That is already in use. Try signing in again.',
	captcha_invalid: 'We could not confirm you are a person. Try again.',
	captcha_failed: 'We could not confirm you are a person. Try again.',
	captcha_unavailable: 'We could not confirm you are a person. Try again.',
	identifier_not_supported: 'We cannot send a code to that. Try another way in.',
	extra_step_required:
		'This account needs one more step that is not ready here yet. Contact support.',
	sign_up_incomplete: 'We need one more detail to finish your account. Contact support.',
	oauth_failed: 'That did not work. Try again, or use a phone number or email.',
	external_account_not_found:
		'We could not set up an account with that login. Try a phone number or email.',
	external_account_exists: 'That login is already linked to an account. Try signing in again.'
};

const FALLBACK_COPY = 'Something went wrong on our end. Try again in a moment.';

function hasCopy(code: string): code is keyof typeof ERROR_COPY {
	return code in ERROR_COPY;
}

export function describeError(error: unknown): string {
	const code = errorCode(error);
	if (code && hasCopy(code)) return ERROR_COPY[code];
	if (error instanceof TypeError) return ERROR_COPY.network_error;
	return FALLBACK_COPY;
}
