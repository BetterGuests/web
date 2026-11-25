import { createHmac, timingSafeEqual } from 'node:crypto';

export const PASS_COOKIE = 'bg_pass';
export const PASS_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const PASS_PURPOSE = 'better-guests-early-access';

export function passFor(password: string): string {
	return createHmac('sha256', password).update(PASS_PURPOSE).digest('base64url');
}

function sameText(left: string, right: string): boolean {
	const a = Buffer.from(left);
	const b = Buffer.from(right);
	return a.length === b.length && timingSafeEqual(a, b);
}

export function isRightPassword(attempt: string, password: string): boolean {
	return password !== '' && sameText(passFor(attempt), passFor(password));
}

export function hasPass(cookie: string | undefined, password: string): boolean {
	return password !== '' && cookie !== undefined && sameText(cookie, passFor(password));
}
