import { getVerificationStatus } from '#lib/persona.js';

let personaEnvironmentId = '';

/** @param {string | undefined | null} id */
export function setPersonaEnvironmentId(id) {
	personaEnvironmentId = id || '';
}

/** @returns {string} */
export function getPersonaEnvironmentId() {
	return personaEnvironmentId;
}

/**
 * @param {{ firstName?: string | null } | null | undefined} user
 * @returns {boolean}
 */
export function needsName(user) {
	return !String(user?.firstName ?? '').trim();
}

/**
 * @typedef {'name' | 'id'} OnboardingStep
 */

/**
 * @param {{ firstName?: string | null } | null | undefined} user
 * @param {{ requireId?: boolean }} [options]
 * @returns {Promise<OnboardingStep | null>}
 */
export async function nextOnboardingStep(user, { requireId = false } = {}) {
	if (needsName(user)) return 'name';
	if (!requireId || !personaEnvironmentId) return null;
	try {
		const { verified } = await getVerificationStatus();
		return verified ? null : 'id';
	} catch {
		return 'id';
	}
}
