const STORAGE_KEY = 'bg:cookie-consent';

/** @typedef {'accepted' | 'declined' | null} Choice */

/** @type {Set<() => void>} */
const analyticsLoaders = new Set();

/** @returns {Choice} */
function readChoice() {
	try {
		const value = localStorage.getItem(STORAGE_KEY);
		return value === 'accepted' || value === 'declined' ? value : null;
	} catch {
		return null;
	}
}

export const consent = $state({ choice: /** @type {Choice} */ (null), ready: false, open: false });

export function initConsent() {
	consent.choice = readChoice();
	consent.ready = true;
	consent.open = consent.choice === null;
	if (consent.choice === 'accepted') runAnalyticsLoaders();
}

/** @param {'accepted' | 'declined'} choice */
export function setConsent(choice) {
	consent.choice = choice;
	consent.open = false;
	try {
		localStorage.setItem(STORAGE_KEY, choice);
	} catch {
		return;
	} finally {
		if (choice === 'accepted') runAnalyticsLoaders();
	}
}

export function openCookieSettings() {
	consent.open = true;
}

function runAnalyticsLoaders() {
	for (const load of analyticsLoaders) load();
	analyticsLoaders.clear();
}

/** @param {() => void} load */
export function whenAnalyticsAllowed(load) {
	if (consent.choice === 'accepted') load();
	else analyticsLoaders.add(load);
}
