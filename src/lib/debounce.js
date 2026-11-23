export const SEARCH_DEBOUNCE_MS = 300;

/**
 * @template {unknown[]} Args
 * @param {(...args: Args) => void} fn
 * @param {number} [wait]
 */
export function debounce(fn, wait = SEARCH_DEBOUNCE_MS) {
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let timer;
	const run = (/** @type {Args} */ ...args) => {
		clearTimeout(timer);
		timer = setTimeout(() => fn(...args), wait);
	};
	run.cancel = () => clearTimeout(timer);
	return run;
}
