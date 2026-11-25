export function toggleOne(selected: readonly string[], id: string): string[] {
	return selected.includes(id) ? selected.filter((entry) => entry !== id) : [...selected, id];
}

export function toggleAll(selected: readonly string[], ids: readonly string[]): string[] {
	return ids.every((id) => selected.includes(id)) ? [] : [...ids];
}
