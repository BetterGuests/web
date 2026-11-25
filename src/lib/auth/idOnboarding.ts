const ONBOARDING_STORAGE_KEY = 'bg:id-onboarding-seen';

export function readOnboardingSeen(): boolean {
	try {
		return localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'yes';
	} catch {
		return false;
	}
}

export function saveOnboardingSeen(): void {
	try {
		localStorage.setItem(ONBOARDING_STORAGE_KEY, 'yes');
	} catch {
		return;
	}
}
