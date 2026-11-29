import { api, apiAbsoluteUrl, ApiError, authToken } from '#lib/api/api.ts';
import { readArray, readOptionalString, readString } from '#lib/api/json.ts';
import {
	feedbackBody,
	parseStep,
	type FeedbackDraft,
	type FeedbackKind,
	type FeedbackStep
} from '#lib/feedback/feedback.ts';
import { base64Of } from '#lib/feedback/screenshotFile.ts';

export interface TeamFeedback {
	readonly id: string;
	readonly senderName: string;
	readonly kind: FeedbackKind;
	readonly step: FeedbackStep;
	readonly message: string;
	readonly platform: 'web' | 'ios';
	readonly page: string;
	readonly hasScreenshot: boolean;
	readonly createdAt: string;
	readonly resolvedAt?: string;
}

function parseTeamFeedback(raw: unknown): TeamFeedback {
	return {
		id: readString(raw, 'id'),
		senderName: readString(raw, 'sender_name', 'Member'),
		kind: readString(raw, 'kind') === 'idea' ? 'idea' : 'bug',
		step: parseStep(readString(raw, 'step')),
		message: readString(raw, 'message'),
		platform: readString(raw, 'platform') === 'ios' ? 'ios' : 'web',
		page: readString(raw, 'page'),
		hasScreenshot:
			typeof raw === 'object' &&
			raw !== null &&
			'has_screenshot' in raw &&
			raw.has_screenshot === true,
		createdAt: readString(raw, 'created_at'),
		resolvedAt: readOptionalString(raw, 'resolved_at')
	};
}

export async function sendFeedback(draft: FeedbackDraft): Promise<void> {
	const screenshot = draft.screenshot ? await base64Of(draft.screenshot) : '';
	await api('/api/v1/feedback', { method: 'POST', body: feedbackBody(draft, screenshot) });
}

export async function listFeedback(status: 'open' | 'closed'): Promise<TeamFeedback[]> {
	const json = await api(`/api/v1/admin/feedback?status=${status}`);
	return readArray(json, 'feedback').map(parseTeamFeedback);
}

export async function feedbackScreenshot(id: string): Promise<Blob> {
	const token = await authToken();
	const response = await fetch(
		apiAbsoluteUrl(`/api/v1/admin/feedback/${encodeURIComponent(id)}/screenshot`),
		{ headers: token ? { Authorization: `Bearer ${token}` } : {} }
	);
	if (!response.ok) throw new ApiError(response.status, 'We could not load that screenshot.');
	return response.blob();
}

export async function resolveFeedback(id: string): Promise<void> {
	await api(`/api/v1/admin/feedback/${encodeURIComponent(id)}/resolve`, { method: 'POST' });
}
