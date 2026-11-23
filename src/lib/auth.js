import { safeNextPath } from '#lib/persona.js';

export const CODE_LENGTH = 6;
export const RESEND_COOLDOWN_SECONDS = 30;
export const CODE_LIFETIME_MINUTES = 10;
export const SIGN_IN_PATH = '/sign-in';
export const SSO_CALLBACK_PATH = '/sign-in/sso-callback';
export const DEFAULT_DESTINATION = '/';

const US_COUNTRY_CODE = '1';
const US_NATIONAL_DIGITS = 10;
const MIN_INTERNATIONAL_DIGITS = 8;
const MAX_INTERNATIONAL_DIGITS = 15;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AUTH_PATH_PREFIXES = ['/sign-in', '/sign-up'];

const OAUTH_STRATEGIES = {
	google: 'oauth_google',
	apple: 'oauth_apple'
};

const CODE_STRATEGIES = {
	email: 'email_code',
	phone: 'phone_code'
};

/**
 * @typedef {'email' | 'phone'} ContactKind
 * @typedef {'google' | 'apple'} Provider
 * @typedef {'signIn' | 'signUp'} FlowKind
 * @typedef {NonNullable<import('svelte-clerk').ClerkContext['clerk']>} Clerk
 * @typedef {Object} Verification
 * @property {FlowKind} flow
 * @property {ContactKind} kind
 * @property {string} identifier
 */

/**
 * @param {string | null} next
 * @returns {string}
 */
export function returnPath(next) {
	if (next) return next;
	const { pathname, search } = window.location;
	const here = `${pathname}${search}`;
	return AUTH_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))
		? DEFAULT_DESTINATION
		: here;
}

/**
 * @param {string} raw
 * @param {string} origin
 * @returns {string | null}
 */
function toSameOriginPath(raw, origin) {
	try {
		const parsed = new URL(raw, origin);
		return parsed.origin === origin ? `${parsed.pathname}${parsed.search}${parsed.hash}` : null;
	} catch {
		return null;
	}
}

/**
 * @param {{origin: string, searchParams: {get: (name: string) => string | null}}} url
 * @returns {string}
 */
export function resolveDestination(url) {
	const raw = url.searchParams.get('next') ?? url.searchParams.get('redirect_url');
	if (!raw) return DEFAULT_DESTINATION;
	const candidate = raw.startsWith('/') ? raw : toSameOriginPath(raw, url.origin);
	const safe = safeNextPath(candidate);
	if (!safe || AUTH_PATH_PREFIXES.some((prefix) => safe.startsWith(prefix))) {
		return DEFAULT_DESTINATION;
	}
	return safe;
}

/**
 * @param {string} raw
 * @returns {string | null}
 */
export function normalizePhone(raw) {
	const trimmed = raw.trim();
	const digits = trimmed.replace(/\D/g, '');
	if (trimmed.startsWith('+')) {
		const valid =
			digits.length >= MIN_INTERNATIONAL_DIGITS && digits.length <= MAX_INTERNATIONAL_DIGITS;
		return valid ? `+${digits}` : null;
	}
	if (digits.length === US_NATIONAL_DIGITS) return `+${US_COUNTRY_CODE}${digits}`;
	if (digits.length === US_NATIONAL_DIGITS + 1 && digits.startsWith(US_COUNTRY_CODE)) {
		return `+${digits}`;
	}
	return null;
}

/**
 * @param {string} raw
 * @returns {string | null}
 */
export function normalizeEmail(raw) {
	const trimmed = raw.trim().toLowerCase();
	return EMAIL_PATTERN.test(trimmed) ? trimmed : null;
}

/**
 * @param {ContactKind} kind
 * @param {string} raw
 * @returns {string | null}
 */
export function normalizeIdentifier(kind, raw) {
	return kind === 'phone' ? normalizePhone(raw) : normalizeEmail(raw);
}

/**
 * @param {ContactKind} kind
 * @param {string} identifier
 * @returns {string}
 */
export function displayIdentifier(kind, identifier) {
	if (kind === 'email') return identifier;
	const national = identifier.match(/^\+1(\d{3})(\d{3})(\d{4})$/);
	return national ? `+1 (${national[1]}) ${national[2]}-${national[3]}` : identifier;
}

/**
 * @param {number} readyAt
 * @param {number} now
 * @returns {number}
 */
export function cooldownSecondsLeft(readyAt, now) {
	return Math.max(0, Math.ceil((readyAt - now) / 1000));
}

/**
 * @param {string} code
 * @returns {Error & {code: string}}
 */
function authError(code) {
	return Object.assign(new Error(code), { code });
}

/**
 * @param {any} error
 * @returns {string | undefined}
 */
export function errorCode(error) {
	return error?.errors?.[0]?.code ?? error?.code;
}

/**
 * @param {any} error
 * @returns {boolean}
 */
export function isAlreadySignedIn(error) {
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
	oauth_failed: 'That did not work. Try again, or use a phone number or email.'
};

const FALLBACK_COPY = 'Something went wrong on our end. Try again in a moment.';

/**
 * @param {any} error
 * @returns {string}
 */
export function describeError(error) {
	const code = errorCode(error);
	if (code && code in ERROR_COPY) return ERROR_COPY[/** @type {keyof typeof ERROR_COPY} */ (code)];
	if (error instanceof TypeError) return ERROR_COPY.network_error;
	return FALLBACK_COPY;
}

/**
 * @param {Clerk} clerk
 * @param {Provider} provider
 * @param {string} destination
 * @returns {Promise<void>}
 */
export function startOAuth(clerk, provider, destination) {
	const origin = window.location.origin;
	return /** @type {any} */ (clerk.client).signIn.authenticateWithRedirect({
		strategy: OAUTH_STRATEGIES[provider],
		redirectUrl: `${origin}${SSO_CALLBACK_PATH}`,
		redirectUrlComplete: `${origin}${destination}`
	});
}

/**
 * @param {any} signIn
 * @param {ContactKind} kind
 * @returns {Promise<void>}
 */
async function sendSignInCode(signIn, kind) {
	const strategy = CODE_STRATEGIES[kind];
	const factor = signIn.supportedFirstFactors?.find(
		(/** @type {any} */ candidate) => candidate.strategy === strategy
	);
	if (!factor) throw authError('identifier_not_supported');
	await signIn.prepareFirstFactor(
		kind === 'email'
			? { strategy, emailAddressId: factor.emailAddressId }
			: { strategy, phoneNumberId: factor.phoneNumberId }
	);
}

/**
 * @param {Clerk} clerk
 * @param {ContactKind} kind
 * @param {string} identifier
 * @returns {Promise<void>}
 */
async function startSignIn(clerk, kind, identifier) {
	const signIn = await /** @type {any} */ (clerk.client).signIn.create({ identifier });
	await sendSignInCode(signIn, kind);
}

/**
 * @param {Clerk} clerk
 * @param {ContactKind} kind
 * @param {string} identifier
 * @returns {Promise<void>}
 */
async function startSignUp(clerk, kind, identifier) {
	const signUp = await /** @type {any} */ (clerk.client).signUp.create(
		kind === 'email' ? { emailAddress: identifier } : { phoneNumber: identifier }
	);
	await sendSignUpCode(signUp, kind);
}

/**
 * @param {any} signUp
 * @param {ContactKind} kind
 * @returns {Promise<void>}
 */
async function sendSignUpCode(signUp, kind) {
	if (kind === 'email') await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
	else await signUp.preparePhoneNumberVerification({ strategy: 'phone_code' });
}

/**
 * @param {Clerk} clerk
 * @param {ContactKind} kind
 * @param {string} identifier
 * @returns {Promise<Verification>}
 */
export async function startVerification(clerk, kind, identifier) {
	try {
		await startSignIn(clerk, kind, identifier);
		return { flow: 'signIn', kind, identifier };
	} catch (error) {
		if (errorCode(error) !== 'form_identifier_not_found') throw error;
	}
	await startSignUp(clerk, kind, identifier);
	return { flow: 'signUp', kind, identifier };
}

/**
 * @param {Clerk} clerk
 * @param {Verification} verification
 * @returns {Promise<void>}
 */
export async function resendCode(clerk, verification) {
	const { flow, kind } = verification;
	if (flow === 'signUp') {
		await sendSignUpCode(/** @type {any} */ (clerk.client).signUp, kind);
		return;
	}
	await sendSignInCode(/** @type {any} */ (clerk.client).signIn, kind);
}

/**
 * @param {Clerk} clerk
 * @param {string} sessionId
 * @returns {Promise<void>}
 */
async function activateSession(clerk, sessionId) {
	await clerk.setActive({
		session: sessionId,
		navigate: async ({ decorateUrl }) => {
			const target = decorateUrl(returnPath(null));
			if (/^https?:/i.test(target) && !target.startsWith(window.location.origin)) {
				window.location.assign(target);
			}
		}
	});
}

/**
 * @param {Clerk} clerk
 * @param {Verification} verification
 * @param {string} code
 * @returns {Promise<void>}
 */
export async function submitCode(clerk, verification, code) {
	const { flow, kind } = verification;
	const strategy = CODE_STRATEGIES[kind];
	const client = /** @type {any} */ (clerk.client);
	if (flow === 'signIn') {
		const attempt = await client.signIn.attemptFirstFactor({ strategy, code });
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
