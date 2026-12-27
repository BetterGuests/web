import { SvelteSet } from 'svelte/reactivity';

const hidden = new SvelteSet<string>();

export function hideListings(ids: readonly string[]): void {
	for (const id of ids) hidden.add(id);
}

export function showListings(ids: readonly string[]): void {
	for (const id of ids) hidden.delete(id);
}

export function withoutHidden<T extends { readonly id: string }>(listings: readonly T[]): T[] {
	return listings.filter(({ id }) => !hidden.has(id));
}
