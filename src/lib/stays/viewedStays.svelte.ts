import { untrack } from 'svelte';

const STORAGE_KEY = 'bg.viewed-stays.v1';
export const VIEWED_STAYS_MAX = 24;

interface ViewedStore {
	ids: string[];
	loaded: boolean;
}

export const viewedStays: ViewedStore = $state({ ids: [], loaded: false });

function readStored(): string[] {
	try {
		const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
		return Array.isArray(parsed)
			? parsed.filter((id): id is string => typeof id === 'string').slice(0, VIEWED_STAYS_MAX)
			: [];
	} catch {
		return [];
	}
}

function persist(): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(viewedStays.ids));
	} catch {
		return;
	}
}

export function loadViewedStays(): void {
	untrack(() => {
		if (viewedStays.loaded || typeof localStorage === 'undefined') return;
		viewedStays.ids = readStored();
		viewedStays.loaded = true;
	});
}

export function recordViewedStay(stayId: string): void {
	untrack(() => {
		loadViewedStays();
		viewedStays.ids = [stayId, ...viewedStays.ids.filter((id) => id !== stayId)].slice(
			0,
			VIEWED_STAYS_MAX
		);
		persist();
	});
}

export function clearViewedStays(): void {
	viewedStays.ids = [];
	persist();
}
