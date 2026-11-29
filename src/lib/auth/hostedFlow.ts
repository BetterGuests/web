import { readString } from '../api/json.ts';
import type { AttemptStore, Inquiry } from './types.ts';

const HOSTED_FLOW_URL = 'https://inquiry.withpersona.com/verify';
const VERIFY_PATH = '/verify';
const INQUIRY_PARAM = 'inquiry-id';
const RETURN_KEY = 'bg.idCheck.return';

function returnUrl(origin: string, next: string | null): URL {
	const url = new URL(VERIFY_PATH, origin);
	if (next) url.searchParams.set('next', next);
	return url;
}

export function idCheckUrl(
	{ inquiryId, sessionToken, hostedUrl }: Inquiry,
	origin: string,
	next: string | null
): string {
	if (hostedUrl) return hostedUrl;
	const back = returnUrl(origin, next);
	if (!sessionToken) {
		back.searchParams.set(INQUIRY_PARAM, inquiryId);
		return back.href;
	}
	const hosted = new URL(HOSTED_FLOW_URL);
	hosted.searchParams.set(INQUIRY_PARAM, inquiryId);
	hosted.searchParams.set('session-token', sessionToken);
	hosted.searchParams.set('redirect-uri', back.href);
	return hosted.href;
}

export function returnedInquiryId(url: { searchParams: Pick<URLSearchParams, 'get'> }): string {
	return url.searchParams.get(INQUIRY_PARAM) ?? '';
}

function defaultStorage(): AttemptStore | undefined {
	try {
		return typeof sessionStorage === 'undefined' ? undefined : sessionStorage;
	} catch {
		return undefined;
	}
}

export function rememberReturn(
	{ inquiryId, hostedUrl }: Inquiry,
	next: string | null,
	storage: AttemptStore | undefined = defaultStorage()
): void {
	if (!hostedUrl) return;
	try {
		storage?.setItem(RETURN_KEY, JSON.stringify({ inquiryId, next: next ?? '' }));
	} catch (failure) {
		console.warn('Could not remember where the ID check started', failure);
	}
}

export function claimReturnUrl(
	origin: string,
	storage: AttemptStore | undefined = defaultStorage()
): string {
	try {
		const saved: unknown = JSON.parse(storage?.getItem(RETURN_KEY) ?? 'null');
		storage?.removeItem(RETURN_KEY);
		const inquiryId = readString(saved, 'inquiryId');
		if (!inquiryId) return '';
		const back = returnUrl(origin, readString(saved, 'next') || null);
		back.searchParams.set(INQUIRY_PARAM, inquiryId);
		return back.href;
	} catch {
		return '';
	}
}

export function leaveForIdCheck(inquiry: Inquiry, next: string | null): void {
	rememberReturn(inquiry, next);
	window.location.assign(idCheckUrl(inquiry, window.location.origin, next));
}
