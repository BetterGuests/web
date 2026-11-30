import type { BookingStatus } from '#lib/api/bookings.ts';

export type ReportTarget = 'listing' | 'host' | 'guest';

export type ReportReason =
	| 'inaccurate'
	| 'not_real'
	| 'scam'
	| 'unsafe'
	| 'offensive'
	| 'off_platform_payment'
	| 'harassment'
	| 'discrimination'
	| 'property_damage'
	| 'other';

export type ReportContext =
	| { readonly listingId: string }
	| { readonly bookingId: string }
	| { readonly conversationId: string };

export interface ReportDraft {
	readonly target: ReportTarget;
	readonly reason: ReportReason | '';
	readonly details: string;
	readonly context: ReportContext;
}

export const MAX_REPORT_DETAILS = 4000;

const REASON_LABELS: Readonly<Record<ReportReason, string>> = {
	inaccurate: 'It’s inaccurate or incorrect',
	not_real: 'It’s not a real place to stay',
	scam: 'Scam or fraud',
	unsafe: 'Safety concern',
	offensive: 'Offensive content',
	off_platform_payment: 'Asked to pay or talk off Better Guests',
	harassment: 'Harassment or abuse',
	discrimination: 'Discrimination',
	property_damage: 'Damage or broken house rules',
	other: 'Something else'
};

const REASONS_BY_TARGET: Readonly<Record<ReportTarget, readonly ReportReason[]>> = {
	listing: ['inaccurate', 'not_real', 'scam', 'other'],
	host: ['scam', 'off_platform_payment', 'harassment', 'discrimination', 'unsafe', 'other'],
	guest: [
		'property_damage',
		'scam',
		'off_platform_payment',
		'harassment',
		'discrimination',
		'unsafe',
		'other'
	]
};

const LISTING_LABELS: Readonly<Partial<Record<ReportReason, string>>> = {
	scam: 'It’s a scam',
	other: 'It’s something else'
};

export function reasonsFor(
	target: ReportTarget,
	stayStarted = false
): { value: ReportReason; label: string }[] {
	return REASONS_BY_TARGET[target]
		.filter((value) => stayStarted || value !== 'property_damage')
		.map((value) => ({
			value,
			label: (target === 'listing' ? LISTING_LABELS[value] : undefined) ?? REASON_LABELS[value]
		}));
}

export function stayHasStarted(
	status: BookingStatus,
	checkInAt: string | undefined,
	now: Date
): boolean {
	const underway = status === 'confirmed' || status === 'completed';
	return underway && checkInAt !== undefined && Date.parse(checkInAt) <= now.getTime();
}

export function reasonLabel(reason: string): string {
	return (REASON_LABELS as Partial<Record<string, string>>)[reason] ?? 'Something else';
}

export function canSendReport(draft: ReportDraft): boolean {
	const details = draft.details.trim();
	return (
		draft.reason !== '' &&
		REASONS_BY_TARGET[draft.target].includes(draft.reason) &&
		details.length > 0 &&
		Array.from(details).length <= MAX_REPORT_DETAILS
	);
}

function contextFields(context: ReportContext): Record<string, string> {
	if ('bookingId' in context) return { booking_id: context.bookingId };
	if ('conversationId' in context) return { conversation_id: context.conversationId };
	return { listing_id: context.listingId };
}

export function reportBody(draft: ReportDraft): Record<string, string> {
	return {
		target: draft.target,
		reason: draft.reason,
		details: draft.details.trim(),
		...contextFields(draft.context)
	};
}

export function reportFailure(status: number, message: string): string | null {
	if (status !== 400 && status !== 404 && status !== 409) return null;
	if (!message) return null;
	return `${message.charAt(0).toUpperCase()}${message.slice(1)}.`;
}
