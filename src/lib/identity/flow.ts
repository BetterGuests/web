import type { VerificationState } from '#lib/auth/types.ts';
import type { DocumentType, IdSession, SessionState, Side } from '#lib/identity/types.ts';
import { verifiedReturnPath } from '#lib/trips/pageAccess.ts';

export const CONTINUE_PATH = '/verify/continue';
export const UPDATE_ID_PATH = '/verify/id?update=1&next=/account';
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,128}$/;
const BEING_CHECKED: readonly SessionState[] = ['processing', 'manual_review'];

export type Opening =
	| { readonly step: 'leave'; readonly path: string }
	| { readonly step: 'result'; readonly session: IdSession }
	| { readonly step: 'disclosure' };

interface Arrival {
	readonly standing: VerificationState | null;
	readonly latest: IdSession | null;
	readonly next: string | null;
	readonly updating: boolean;
}

export function openingStep({ standing, latest, next, updating }: Arrival): Opening {
	const passed = standing && !updating ? verifiedReturnPath(standing, next) : null;
	if (passed) return { step: 'leave', path: passed };
	if (latest && BEING_CHECKED.includes(latest.state)) return { step: 'result', session: latest };
	const lapsed = standing?.verified === false;
	if (latest?.state === 'verified' && !lapsed && !updating) {
		return { step: 'result', session: latest };
	}
	return { step: 'disclosure' };
}

export type UpdateStanding = 'open' | 'pending' | 'declined';

export function updateStanding(latest: IdSession | null): UpdateStanding {
	if (!latest) return 'open';
	if (BEING_CHECKED.includes(latest.state)) return 'pending';
	return latest.state === 'rejected' ? 'declined' : 'open';
}

export function handoffLink(origin: string, token: string): string {
	return `${origin}${CONTINUE_PATH}#t=${encodeURIComponent(token)}`;
}

export function takeHandoffToken(scope: { __bgIdHandoff?: string }, hash: string): string | null {
	const stashed = scope.__bgIdHandoff;
	delete scope.__bgIdHandoff;
	return tokenFromFragment(stashed ?? hash);
}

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

// frontOnly: the barcode won't be read (issuers.ts), so the back isn't needed.
export function sidesFor(kind: DocumentType, selfieRequired = false, frontOnly = false): Side[] {
	const document: Side[] =
		kind === 'passport' ? ['passport'] : frontOnly ? ['front'] : ['front', 'back'];
	return selfieRequired ? [...document, 'selfie'] : document;
}

export const SIDE_NAMES: Record<Side, string> = {
	front: 'Front',
	back: 'Back',
	passport: 'Photo page',
	selfie: 'Selfie'
};

export const SIDE_PROMPTS: Record<Side, { title: string; hint: string }> = {
	front: { title: 'Front of your ID', hint: 'Fit the whole card inside the frame.' },
	back: { title: 'Back of your ID', hint: 'Make sure the barcode is sharp and not shiny.' },
	passport: {
		title: 'Passport photo page',
		hint: 'Include the two lines of letters and arrows at the bottom.'
	},
	selfie: {
		title: 'Take a selfie',
		hint: 'Look at the camera with your whole face inside the outline.'
	}
};

const PROBLEM_TIPS: Record<string, string> = {
	blurry: 'It looks a little blurry. Hold still or tap to focus.',
	glare: 'There’s glare. Tilt the ID away from the light.',
	too_dark: 'It’s a bit dark. Try somewhere brighter.'
};

const SELFIE_TIPS: Record<string, string> = {
	...PROBLEM_TIPS,
	blurry: 'It looks a little blurry. Hold still and try again.',
	glare: 'There’s glare. Turn away from the bright light.'
};

export function photoTips(problems: readonly string[], side?: Side): string[] {
	const tips = side === 'selfie' ? SELFIE_TIPS : PROBLEM_TIPS;
	return problems.map((problem) => tips[problem]).filter((tip): tip is string => !!tip);
}

export function readyToSend(session: IdSession, frontOnly = false): boolean {
	if (!session.documentType) return false;
	return sidesFor(session.documentType, session.selfieRequired, frontOnly).every((side) =>
		session.sidesUploaded.includes(side)
	);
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

export function codeExpired(session: IdSession, expiresAt: number, now: number): boolean {
	return session.state === 'awaiting_document' && !session.phoneConnected && now >= expiresAt;
}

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
