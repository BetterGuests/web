import type { ErrorCopy, ErrorFamily, ErrorImage, ErrorKind } from '#lib/content/types.ts';

const HTTP_REDIRECT_MIN = 300;
const HTTP_CLIENT_ERROR_MIN = 400;
const HTTP_SERVER_ERROR_MIN = 500;

const KEY: ErrorImage = { image: '/icons/self-checkin.webp', alt: 'A brass key' };
const DOG: ErrorImage = { image: '/icons/pets.webp', alt: 'A golden retriever sitting' };
const PARKING: ErrorImage = { image: '/icons/parking.webp', alt: 'A green parking sign' };

const CLIENT_COPY: Readonly<Record<number, ErrorCopy | undefined>> = {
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

const SERVER_COPY: Readonly<Record<number, ErrorCopy | undefined>> = {
	502: {
		title: 'Our server is catching its breath',
		message:
			'We could not get a clean answer from our servers. Give it a few seconds and try again.'
	},
	503: {
		title: 'Back in a moment',
		message: 'Better Guests is briefly unavailable. Give it a few seconds and try again.'
	},
	504: {
		title: 'That took too long',
		message: 'Our servers did not answer in time. Try again in a moment.'
	}
};

const OFFLINE_COPY: ErrorCopy = {
	title: 'You seem to be offline',
	message: 'We could not reach Better Guests. Check your connection and try again.'
};

const CLIENT_FALLBACK: ErrorCopy = {
	title: 'That did not work',
	message: 'Something about that request was off. Head back and try again.'
};

export function errorFamily(status: number): ErrorFamily {
	if (status >= HTTP_REDIRECT_MIN && status < HTTP_CLIENT_ERROR_MIN) return 'redirect';
	if (status >= HTTP_CLIENT_ERROR_MIN && status < HTTP_SERVER_ERROR_MIN) return 'client';
	return 'server';
}

export function errorKind(status: number, offline = false): ErrorKind {
	const family = errorFamily(status);
	if (offline) {
		return { family: 'server', ...PARKING, ...OFFLINE_COPY, retry: true, offline: true };
	}
	if (family === 'redirect') {
		return {
			family,
			...KEY,
			title: 'This page has moved',
			message: 'The address changed. Head home and we will point you to the right door.',
			retry: false,
			offline: false
		};
	}
	if (family === 'client') {
		return {
			family,
			...DOG,
			...(CLIENT_COPY[status] ?? CLIENT_FALLBACK),
			retry: false,
			offline: false
		};
	}
	return {
		family,
		...PARKING,
		title: 'We are parked for a moment',
		message: 'Something broke on our side. It is not you. Give it a few seconds and try again.',
		...SERVER_COPY[status],
		retry: true,
		offline: false
	};
}
