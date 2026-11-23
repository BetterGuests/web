export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'bg.theme';
const PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

export const theme: { preference: ThemePreference } = $state({ preference: 'system' });

function isPreference(value: unknown): value is ThemePreference {
	return PREFERENCES.some((preference) => preference === value);
}

function apply(preference: ThemePreference): void {
	const root = document.documentElement;
	if (preference === 'system') delete root.dataset.theme;
	else root.dataset.theme = preference;
}

export function initTheme(): void {
	if (typeof localStorage === 'undefined') return;
	const stored = localStorage.getItem(STORAGE_KEY);
	theme.preference = isPreference(stored) ? stored : 'system';
	apply(theme.preference);
}

export function setTheme(preference: ThemePreference): void {
	theme.preference = preference;
	apply(preference);
	try {
		localStorage.setItem(STORAGE_KEY, preference);
	} catch {
		return;
	}
}
