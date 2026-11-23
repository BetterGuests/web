import { api, ApiError } from '#lib/api.js';
import { BIOMETRIC_POLICY_VERSION } from '#lib/legal.js';

const PENDING_DOB_KEY = 'bg:pending-dob';
const AGE_REQUIRED_CODE = 'age_confirmation_required';
const UNDERAGE_CODE = 'underage';

/** @param {{ month: string, day: string, year: string }} parts */
export function toIsoDate({ month, day, year }) {
	return `${year.padStart(4, '0')}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

/** @param {string} isoDate */
export function rememberPendingDob(isoDate) {
	try {
		sessionStorage.setItem(PENDING_DOB_KEY, isoDate);
	} catch {
		return;
	}
}

/** @returns {string | null} */
function readPendingDob() {
	try {
		return sessionStorage.getItem(PENDING_DOB_KEY);
	} catch {
		return null;
	}
}

function clearPendingDob() {
	try {
		sessionStorage.removeItem(PENDING_DOB_KEY);
	} catch {
		return;
	}
}

/** @param {string} isoDate */
export function confirmAge(isoDate) {
	return api('/api/v1/compliance/age', { method: 'POST', body: { date_of_birth: isoDate } });
}

export async function submitPendingAge() {
	const isoDate = readPendingDob();
	if (!isoDate) return;
	try {
		await confirmAge(isoDate);
		clearPendingDob();
	} catch (error) {
		if (error instanceof ApiError && error.status >= 400 && error.status < 500) clearPendingDob();
	}
}

/** @param {unknown} error */
export function isUnderage(error) {
	return error instanceof ApiError && error.code === UNDERAGE_CODE;
}

/**
 * @param {unknown} error
 * @param {string} next
 * @returns {string | null}
 */
export function ageConfirmationPath(error, next) {
	if (!(error instanceof ApiError) || error.code !== AGE_REQUIRED_CODE) return null;
	return `/confirm-age?next=${encodeURIComponent(next)}`;
}

export function grantBiometricConsent() {
	return api('/api/v1/compliance/consents', {
		method: 'POST',
		body: { kind: 'biometric', policy_version: BIOMETRIC_POLICY_VERSION }
	});
}
