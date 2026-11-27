export const SHARE_TITLE = 'Better Guests';
export const SHARE_TEXT =
	'Join me on Better Guests. Guest ID verification built in, and guests earn cash back. Get early access:';

export function shareLink(origin: string): string {
	return new URL('/', origin).href;
}

export function textMessageHref(url: string): string {
	return `sms:?&body=${encodeURIComponent(`${SHARE_TEXT} ${url}`)}`;
}

export function emailHref(url: string): string {
	const subject = encodeURIComponent(SHARE_TITLE);
	const body = encodeURIComponent(`${SHARE_TEXT}\n\n${url}`);
	return `mailto:?subject=${subject}&body=${body}`;
}
