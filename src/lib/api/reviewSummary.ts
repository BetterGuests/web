import { readNumber, readOptionalString, readString } from '#lib/api/json.ts';
import type { ReviewSummary } from '#lib/trips/types.ts';

export type SummarySource = 'listing' | 'guest';

const UPDATED_DAY = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	timeZone: 'UTC'
});

export function parseReviewSummary(raw: unknown): ReviewSummary {
	return {
		summary: readString(raw, 'summary').trim(),
		reviewCount: readNumber(raw, 'review_count'),
		updatedAt: readOptionalString(raw, 'updated_at')
	};
}

export function summaryLabel(source: SummarySource, reviewCount: number): string {
	const authors = source === 'listing' ? 'guest' : 'host';
	return `AI summary of ${reviewCount} ${authors} ${reviewCount === 1 ? 'review' : 'reviews'}`;
}

export function summaryUpdated(updatedAt: string | undefined): string {
	if (!updatedAt) return '';
	const when = new Date(updatedAt);
	return Number.isNaN(when.getTime()) ? '' : `Updated ${UPDATED_DAY.format(when)}`;
}
