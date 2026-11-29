import type { DocumentType, IdSession, SessionState, Side } from '#lib/identity/types.ts';

export const CONTINUE_PATH = '/verify/continue';
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,128}$/;

/**
 * The phone link. The token goes in the URL fragment (after #), which
 * browsers never send to a server, so it can't end up in logs or analytics.
 */
export function handoffLink(origin: string, token: string): string {
	return `${origin}${CONTINUE_PATH}#t=${encodeURIComponent(token)}`;
}

/**
 * The token app.html moved off the address bar before any script ran, or
 * the current fragment as a fallback. It's removed once read.
 */
export function takeHandoffToken(scope: { __bgIdHandoff?: string }, hash: string): string | null {
	const stashed = scope.__bgIdHandoff;
	delete scope.__bgIdHandoff;
	return tokenFromFragment(stashed ?? hash);
}

/** Reads the token from location.hash, or null if it isn't well formed. */
export function tokenFromFragment(hash: string): string | null {
	const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
	const token = params.get('t');
	return token && TOKEN_PATTERN.test(token) ? token : null;
}

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
	drivers_license: 'Driver’s license',
	state_id: 'State ID',
	passport: 'Passport'
};

export function sidesFor(kind: DocumentType): Side[] {
	return kind === 'passport' ? ['passport'] : ['front', 'back'];
}

export const SIDE_PROMPTS: Record<Side, { title: string; hint: string }> = {
	front: { title: 'Front of your ID', hint: 'Fit the whole card inside the frame.' },
	back: { title: 'Back of your ID', hint: 'Make sure the barcode is sharp and not shiny.' },
	passport: {
		title: 'Passport photo page',
		hint: 'Include the two lines of letters and arrows at the bottom.'
	}
};

const PROBLEM_TIPS: Record<string, string> = {
	blurry: 'It looks a little blurry. Hold still or tap to focus.',
	glare: 'There’s glare. Tilt the ID away from the light.',
	too_dark: 'It’s a bit dark. Try somewhere brighter.'
};

/** Capture hints. They never block sending: a person reviews every photo. */
export function photoTips(problems: readonly string[]): string[] {
	return problems.map((problem) => PROBLEM_TIPS[problem]).filter((tip): tip is string => !!tip);
}

export function readyToSend(session: IdSession): boolean {
	if (!session.documentType) return false;
	return sidesFor(session.documentType).every((side) => session.sidesUploaded.includes(side));
}

export type DesktopStep =
	| 'waiting'
	| 'connected'
	| 'capturing'
	| 'processing'
	| 'review'
	| 'verified'
	| 'unsuccessful'
	| 'expired';

/** What the desktop shows while the phone does the work. */
export function desktopStep(session: IdSession): DesktopStep {
	switch (session.state) {
		case 'awaiting_document':
			return session.phoneConnected ? 'connected' : 'waiting';
		case 'document_received':
			return 'capturing';
		case 'processing':
			return 'processing';
		case 'manual_review':
			return 'review';
		case 'verified':
			return 'verified';
		case 'rejected':
		case 'revoked':
			return 'unsuccessful';
		default:
			return 'expired';
	}
}

const FINISHED: readonly SessionState[] = [
	'manual_review',
	'verified',
	'rejected',
	'expired',
	'cancelled',
	'revoked'
];

export function stopsPolling(state: SessionState): boolean {
	return FINISHED.includes(state) && state !== 'manual_review';
}

export const DECISION_COPY: Record<string, string> = {
	unreadable: 'We couldn’t read your ID clearly.',
	expired: 'That ID has expired.',
	mismatch: 'The details on the ID didn’t match each other.',
	suspected_tampering: 'We couldn’t accept that ID.',
	unsupported_document: 'We can’t accept that type of document yet.',
	review_window_closed: 'We didn’t review your photos in time, so we deleted them.',
	revoked_by_team: 'Our team withdrew this check.'
};
