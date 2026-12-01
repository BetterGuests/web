import { getContext, setContext } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import type { OpenListingTool } from '#lib/stays/listingTools.ts';

export interface ToolSheet {
	readonly listingId: string;
	close: () => void;
}

const TOOL_SHEET = Symbol('tool-sheet');

export function setToolSheet(sheet: ToolSheet): void {
	setContext(TOOL_SHEET, sheet);
}

export function toolSheet(): ToolSheet | undefined {
	return getContext<ToolSheet | undefined>(TOOL_SHEET);
}

export function showListingTool(next: OpenListingTool): void {
	const replace = Boolean(page.state.listingTool);
	// eslint-disable-next-line svelte/no-navigation-without-resolve
	void goto(page.url.href, {
		state: { ...page.state, listingTool: next },
		shallow: true,
		replace
	});
}

export function openFromClick(event: MouseEvent, next: OpenListingTool): void {
	if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
	event.preventDefault();
	showListingTool(next);
}
