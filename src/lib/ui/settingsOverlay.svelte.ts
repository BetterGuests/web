export type SettingsTab =
	'profile' | 'verification' | 'account' | 'billing' | 'integrations' | 'apps' | 'notifications';

export const settingsOverlay: { open: boolean; tab: SettingsTab } = $state({
	open: false,
	tab: 'profile'
});

export function openSettings(tab: SettingsTab = 'profile'): void {
	settingsOverlay.tab = tab;
	settingsOverlay.open = true;
}

export function closeSettings(): void {
	settingsOverlay.open = false;
}
