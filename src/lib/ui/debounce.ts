import type { Debounced } from '#lib/ui/types.ts';

export const SEARCH_DEBOUNCE_MS = 300;

export function debounce<Args extends unknown[]>(
	fn: (...args: Args) => void,
	wait = SEARCH_DEBOUNCE_MS
): Debounced<Args> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const run = (...args: Args) => {
		clearTimeout(timer);
		timer = setTimeout(() => {
			fn(...args);
		}, wait);
	};
	run.cancel = () => {
		clearTimeout(timer);
	};
	return run;
}
