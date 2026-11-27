import { api } from '#lib/api/api.ts';
import { readArray, readNumber, readOptionalString, readString } from '#lib/api/json.ts';
import { reportBody, type ReportDraft, type ReportTarget } from '#lib/reports/reports.ts';

export type ReportOutcome = 'actioned' | 'dismissed';

export interface UserReport {
	readonly id: string;
	readonly target: ReportTarget;
	readonly reason: string;
	readonly details: string;
	readonly status: 'open' | ReportOutcome;
	readonly reporterName: string;
	readonly subjectId: string;
	readonly subjectName: string;
	readonly subjectReports: number;
	readonly listingId?: string;
	readonly listingTitle: string;
	readonly bookingId?: string;
	readonly fromConversation: boolean;
	readonly note?: string;
	readonly createdAt: string;
	readonly resolvedAt?: string;
}

function parseTarget(value: string): ReportTarget {
	return value === 'host' || value === 'guest' ? value : 'listing';
}

function parseUserReport(raw: unknown): UserReport {
	const status = readString(raw, 'status');
	return {
		id: readString(raw, 'id'),
		target: parseTarget(readString(raw, 'target')),
		reason: readString(raw, 'reason'),
		details: readString(raw, 'details'),
		status: status === 'actioned' || status === 'dismissed' ? status : 'open',
		reporterName: readString(raw, 'reporter_name', 'Member'),
		subjectId: readString(raw, 'subject_id'),
		subjectName: readString(raw, 'subject_name', 'Member'),
		subjectReports: readNumber(raw, 'subject_reports'),
		listingId: readOptionalString(raw, 'listing_id'),
		listingTitle: readString(raw, 'listing_title'),
		bookingId: readOptionalString(raw, 'booking_id'),
		fromConversation:
			typeof raw === 'object' &&
			raw !== null &&
			'from_conversation' in raw &&
			raw.from_conversation === true,
		note: readOptionalString(raw, 'note'),
		createdAt: readString(raw, 'created_at'),
		resolvedAt: readOptionalString(raw, 'resolved_at')
	};
}

export async function sendReport(draft: ReportDraft): Promise<void> {
	await api('/api/v1/reports', { method: 'POST', body: reportBody(draft) });
}

export async function listUserReports(status: 'open' | 'closed'): Promise<UserReport[]> {
	const json = await api(`/api/v1/admin/user-reports?status=${status}`);
	return readArray(json, 'reports').map(parseUserReport);
}

export async function decideUserReport(
	id: string,
	outcome: ReportOutcome,
	note: string
): Promise<void> {
	await api(`/api/v1/admin/user-reports/${encodeURIComponent(id)}/decision`, {
		method: 'POST',
		body: { outcome, note }
	});
}
