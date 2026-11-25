import type { ErrorCopy, ErrorFamily, ErrorImage, ErrorKind, Problem } from '#lib/content/types.ts';

const HTTP_REDIRECT_MIN = 300;
const HTTP_CLIENT_ERROR_MIN = 400;
const HTTP_SERVER_ERROR_MIN = 500;

const COMPASS: ErrorImage = { image: '/icons/compass.webp', alt: 'A brass compass' };
const LANTERN: ErrorImage = { image: '/icons/camp-lantern.webp', alt: 'A camp lantern' };
const TRAIL_SIGN: ErrorImage = { image: '/icons/trail-sign.webp', alt: 'A hiking trail sign' };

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
		title: 'We looked everywhere',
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
		return { family: 'server', ...LANTERN, ...OFFLINE_COPY, retry: true, offline: true };
	}
	if (family === 'redirect') {
		return {
			family,
			...COMPASS,
			title: 'This page has moved',
			message: 'The address changed. Head home and we will point you to the right door.',
			retry: false,
			offline: false
		};
	}
	if (family === 'client') {
		return {
			family,
			...COMPASS,
			...(CLIENT_COPY[status] ?? CLIENT_FALLBACK),
			retry: false,
			offline: false
		};
	}
	return {
		family,
		...TRAIL_SIGN,
		title: 'Something broke',
		message: 'Something broke on our side. It is not you. Give it a few seconds and try again.',
		...SERVER_COPY[status],
		retry: true,
		offline: false
	};
}

const SIGN_IN_STATUS = 401;
const UNREACHABLE_STATUS = 0;
const OFFLINE_STATUS = 503;
const FINAL_STATUSES: readonly number[] = [403, 404, 410];

export function problemFor(status: number): Problem {
	const unreachable = status === UNREACHABLE_STATUS;
	const kind = errorKind(unreachable ? OFFLINE_STATUS : status, unreachable);
	if (status === SIGN_IN_STATUS) return { ...kind, action: 'signIn' };
	return { ...kind, action: FINAL_STATUSES.includes(status) ? 'none' : 'retry' };
}
