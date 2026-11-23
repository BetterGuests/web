/** @typedef {'redirect' | 'client' | 'server'} ErrorFamily */
/** @typedef {{family: ErrorFamily, image: string, alt: string, title: string, message: string, retry: boolean}} ErrorKind */

const KEY = { image: '/icons/self-checkin.webp', alt: 'A brass key' };
const DOG = { image: '/icons/pets.webp', alt: 'A golden retriever sitting' };
const PARKING = { image: '/icons/parking.webp', alt: 'A green parking sign' };

/** @type {Record<number, {title: string, message: string}>} */
const CLIENT_COPY = {
	401: {
		title: 'Sign in to continue',
		message: 'This page is just for signed-in guests. Sign in and we will open it right up.'
	},
	403: {
		title: 'That door is locked',
		message: 'Your account does not have a key for this page.'
	},
	404: {
		title: 'We sniffed everywhere',
		message: 'That page is not here. It may have moved, or the link may be off by a letter.'
	},
	410: {
		title: 'This one is gone',
		message: 'The page you wanted has been taken down for good.'
	},
	429: {
		title: 'Easy there',
		message: 'Too many requests too fast. Take a breath and try again in a moment.'
	}
};

const CLIENT_FALLBACK = {
	title: 'That did not work',
	message: 'Something about that request was off. Head back and try again.'
};

/** @param {number} status */
export function errorFamily(status) {
	if (status >= 300 && status < 400) return 'redirect';
	if (status >= 400 && status < 500) return 'client';
	return 'server';
}

/**
 * @param {number} status
 * @returns {ErrorKind}
 */
export function errorKind(status) {
	const family = errorFamily(status);
	if (family === 'redirect') {
		return {
			family,
			...KEY,
			title: 'This page has moved',
			message: 'The address changed. Head home and we will point you to the right door.',
			retry: false
		};
	}
	if (family === 'client') {
		return { family, ...DOG, ...(CLIENT_COPY[status] ?? CLIENT_FALLBACK), retry: false };
	}
	return {
		family,
		...PARKING,
		title: 'We are parked for a moment',
		message: 'Something broke on our side. It is not you. Give it a few seconds and try again.',
		retry: true
	};
}
