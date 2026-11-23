import { cubicIn, cubicOut } from 'svelte/easing';

export const prefersReducedMotion = () =>
	typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** @param {number} ms */
export const motionMs = (ms) => (prefersReducedMotion() ? 0 : ms);

/**
 * @param {string} name
 * @param {number} fallback
 */
export const cssMs = (name, fallback) => {
	if (typeof document === 'undefined') return fallback;
	const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	const parsed = Number.parseFloat(raw);
	if (Number.isNaN(parsed)) return fallback;
	return raw.endsWith('ms') ? parsed : parsed * 1000;
};

/**
 * @param {string} name
 * @param {number} fallback
 */
export const cssNumber = (name, fallback) => {
	if (typeof document === 'undefined') return fallback;
	const parsed = Number.parseFloat(
		getComputedStyle(document.documentElement).getPropertyValue(name)
	);
	return Number.isNaN(parsed) ? fallback : parsed;
};

/**
 * @param {Element} _node
 * @param {{direction?: number}} [params]
 */
export function stepIn(_node, { direction = 1 } = {}) {
	const travel = prefersReducedMotion() ? 0 : cssNumber('--motion-slide', 12);
	return {
		duration: cssMs('--motion-base', 200),
		easing: cubicOut,
		css: (/** @type {number} */ t, /** @type {number} */ u) =>
			`opacity: ${t}; transform: translateX(${direction * travel * u}px)`
	};
}

/**
 * @param {HTMLElement} node
 * @param {{direction?: number}} [params]
 */
export function stepOut(node, { direction = 1 } = {}) {
	const travel = prefersReducedMotion() ? 0 : cssNumber('--motion-slide', 12);
	node.style.position = 'absolute';
	node.style.inset = '0 0 auto 0';
	node.style.pointerEvents = 'none';
	node.inert = true;
	return {
		duration: cssMs('--motion-quick', 100),
		easing: cubicIn,
		css: (/** @type {number} */ t, /** @type {number} */ u) =>
			`opacity: ${t}; transform: translateX(${-direction * travel * u}px)`
	};
}

/** @param {boolean} entering */
const popTransition = (entering) => (/** @type {HTMLElement} */ node) => {
	const reduced = prefersReducedMotion();
	const shrink = 1 - cssNumber('--motion-pop-scale', 0.96);
	const rise = cssNumber('--motion-pop-rise', 4);
	if (!entering) node.style.pointerEvents = 'none';
	return {
		duration: cssMs(entering ? '--motion-fast' : '--motion-quick', entering ? 140 : 100),
		easing: entering ? cubicOut : cubicIn,
		css: (/** @type {number} */ t, /** @type {number} */ u) =>
			reduced
				? `opacity: ${t}`
				: `opacity: ${t}; transform: translateY(${-rise * u}px) scale(${1 - shrink * u})`
	};
};

export const popIn = popTransition(true);
export const popOut = popTransition(false);

/** @param {HTMLElement} node */
export function smoothHeight(node) {
	const track = node.firstElementChild;
	if (!track || typeof ResizeObserver === 'undefined') return;
	let lastHeight = -1;

	const observer = new ResizeObserver(([entry]) => {
		const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
		if (height === 0) return;
		if (Math.abs(height - lastHeight) < 0.5) return;
		if (lastHeight >= 0 && !prefersReducedMotion()) node.style.overflow = 'clip';
		node.style.height = `${height}px`;
		lastHeight = height;
	});

	/** @param {TransitionEvent} event */
	const release = (event) => {
		if (event.target === node && event.propertyName === 'height') node.style.overflow = '';
	};

	node.addEventListener('transitionend', release);
	observer.observe(track);
	return {
		destroy() {
			observer.disconnect();
			node.removeEventListener('transitionend', release);
		}
	};
}
