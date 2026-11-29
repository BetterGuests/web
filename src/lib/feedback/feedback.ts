export const FEEDBACK_STEPS = [
	{ value: 'general', label: 'General' },
	{ value: 'booking', label: 'Booking' },
	{ value: 'host_approval', label: 'Host approval' },
	{ value: 'arrival', label: 'Arrival' },
	{ value: 'checkout', label: 'Checkout' },
	{ value: 'reviews', label: 'Reviews' },
	{ value: 'payout', label: 'Payout' }
] as const;

export type FeedbackStep = (typeof FEEDBACK_STEPS)[number]['value'];
export type FeedbackKind = 'bug' | 'idea';

export interface FeedbackDraft {
	readonly kind: FeedbackKind;
	readonly step: FeedbackStep;
	readonly message: string;
	readonly page: string;
	readonly screenshot: Blob | null;
}

export const MAX_FEEDBACK_MESSAGE = 4000;
export const MAX_SCREENSHOT_BYTES = 2 * 1024 * 1024;
const MAX_PAGE_LENGTH = 300;

const STEP_PATHS: readonly (readonly [RegExp, FeedbackStep])[] = [
	[/^\/trips\/[^/]+\/(?:checkout|tasks)(?:\/|$)/, 'checkout'],
	[/^\/trips\/[^/]+/, 'arrival'],
	[/^\/(?:stays|book|search)(?:\/|$)/, 'booking'],
	[/^\/hosting\/requests(?:\/|$)/, 'host_approval'],
	[/^\/hosting\/reviews-waiting(?:\/|$)/, 'reviews'],
	[/^\/hosting\/payouts(?:\/|$)/, 'payout']
];

export function stepForPath(pathname: string): FeedbackStep {
	return STEP_PATHS.find(([pattern]) => pattern.test(pathname))?.[1] ?? 'general';
}

export function stepLabel(step: string): string {
	return FEEDBACK_STEPS.find((option) => option.value === step)?.label ?? 'General';
}

export function parseStep(value: string): FeedbackStep {
	return FEEDBACK_STEPS.find((option) => option.value === value)?.value ?? 'general';
}

export interface KeyPress {
	readonly key: string;
	readonly code: string;
	readonly metaKey: boolean;
	readonly shiftKey: boolean;
}

const CAPTURE_CHORDS: ReadonlySet<string> = new Set([
	'Digit3',
	'Digit4',
	'Digit5',
	'Digit6',
	'KeyS'
]);

export function isScreenshotKey(press: KeyPress): boolean {
	if (press.key === 'PrintScreen') return true;
	return press.metaKey && press.shiftKey && CAPTURE_CHORDS.has(press.code);
}

export function canSendFeedback(draft: FeedbackDraft): boolean {
	const length = draft.message.trim().length;
	return length > 0 && length <= MAX_FEEDBACK_MESSAGE;
}

export function feedbackBody(draft: FeedbackDraft, screenshot: string) {
	return {
		kind: draft.kind,
		step: draft.step,
		message: draft.message.trim(),
		platform: 'web',
		page: draft.page.slice(0, MAX_PAGE_LENGTH),
		...(screenshot ? { screenshot } : {})
	};
}

export function groupByStep<T extends { readonly step: FeedbackStep }>(items: readonly T[]) {
	return FEEDBACK_STEPS.map((step) => ({
		...step,
		items: items.filter((item) => item.step === step.value)
	})).filter((group) => group.items.length > 0);
}
