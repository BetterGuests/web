import type { ConsentAnswer, ConsentChoice, ConsentState } from '#lib/content/types.ts';

const STORAGE_KEY = 'bg:cookie-consent';

function readChoice(): ConsentChoice {
	try {
		const value = localStorage.getItem(STORAGE_KEY);
		return value === 'accepted' || value === 'declined' ? value : null;
	} catch {
		return null;
	}
}

export const consent: ConsentState = $state({
	choice: null,
	ready: false,
	open: false
});

export function initConsent(): void {
	consent.choice = readChoice();
	consent.ready = true;
	consent.open = consent.choice === null;
}

export function setConsent(choice: ConsentAnswer): void {
	consent.choice = choice;
	consent.open = false;
	if (choice === 'accepted') window.__bgLoadGoogle?.();
	try {
		localStorage.setItem(STORAGE_KEY, choice);
	} catch {
		return;
	}
}

export function openCookieSettings(): void {
	consent.open = true;
}
