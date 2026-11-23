import { api } from '#lib/api/api.ts';
import {
	isRecord,
	readArray,
	readBoolean,
	readField,
	readNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';
import { uploadPhoto } from '#lib/cashback/photos.ts';
import type {
	CashbackBundle,
	CashbackTask,
	CashbackTrip,
	FetchOptions,
	HostBooking,
	PendingSubmission,
	RefundStatus,
	ReviewDecision,
	ReviewResult,
	TaskStatus
} from '#lib/cashback/types.ts';

const CENTS_PER_DOLLAR = 100;
const TASK_STATUSES: readonly TaskStatus[] = ['todo', 'checking', 'approved', 'retake'];
const REFUND_STATUSES: readonly RefundStatus[] = ['pending', 'succeeded', 'failed'];

function parseTaskStatus(value: string): TaskStatus {
	return TASK_STATUSES.find((status) => status === value) ?? 'todo';
}

function parseRefundStatus(value: string): RefundStatus | undefined {
	return REFUND_STATUSES.find((status) => status === value);
}

function mapTask(raw: unknown): CashbackTask {
	return {
		key: readString(raw, 'key'),
		label: readString(raw, 'label'),
		hint: readString(raw, 'hint'),
		status: parseTaskStatus(readString(raw, 'status')),
		note: readOptionalString(raw, 'note'),
		photoUrl: readOptionalString(raw, 'photo_url'),
		submissionId: readOptionalString(raw, 'submission_id')
	};
}

function mapBundle(raw: unknown): CashbackBundle {
	return {
		key: readString(raw, 'key'),
		label: readString(raw, 'label'),
		amount: readNumber(raw, 'amount_cents') / CENTS_PER_DOLLAR,
		status: parseTaskStatus(readString(raw, 'status')),
		refundStatus: parseRefundStatus(readString(raw, 'refund_status')),
		tasks: readArray(raw, 'tasks').map(mapTask)
	};
}

function mapPendingSubmission(item: unknown): PendingSubmission {
	const submission = readField(item, 'submission');
	return {
		id: readString(submission, 'id'),
		bookingId: readString(submission, 'booking_id'),
		taskLabel: readString(item, 'task_label'),
		listingTitle: readString(item, 'listing_title'),
		photoUrl: readString(submission, 'photo_url'),
		createdAt: readString(submission, 'created_at')
	};
}

export async function getCashbackTrip(
	id: string,
	options: FetchOptions = {}
): Promise<CashbackTrip> {
	const raw = await api(`/api/v1/bookings/${encodeURIComponent(id)}/cashback`, {
		fetch: options.fetch
	});
	return {
		id,
		verified: readBoolean(raw, 'verified'),
		canEarn: readBoolean(raw, 'can_earn'),
		earned: readNumber(raw, 'earned_cents') / CENTS_PER_DOLLAR,
		bundles: readArray(raw, 'bundles').map(mapBundle)
	};
}

export async function getHostBooking(id: string, options: FetchOptions = {}): Promise<HostBooking> {
	const raw = await api(`/api/v1/hosting/bookings/${encodeURIComponent(id)}/cashback`, {
		fetch: options.fetch
	});
	return {
		id,
		guestId: readString(raw, 'guest_id'),
		listingTitle: readString(raw, 'listing_title'),
		earned: readNumber(raw, 'earned_cents') / CENTS_PER_DOLLAR,
		bundles: readArray(raw, 'bundles').map(mapBundle)
	};
}

export async function getPendingSubmissions(
	options: FetchOptions = {}
): Promise<readonly PendingSubmission[]> {
	const raw = await api('/api/v1/hosting/cashback/pending', { fetch: options.fetch });
	return readArray(raw, 'submissions').map(mapPendingSubmission);
}

export async function submitTaskPhoto(
	bookingId: string,
	taskKey: string,
	photo: File
): Promise<unknown> {
	const photoKey = await uploadPhoto(bookingId, taskKey, photo);
	return api(
		`/api/v1/bookings/${encodeURIComponent(bookingId)}/cashback/tasks/${encodeURIComponent(taskKey)}/photo`,
		{ method: 'POST', body: { photo_key: photoKey } }
	);
}

export async function reviewSubmission(
	submissionId: string,
	decision: ReviewDecision,
	note?: string
): Promise<ReviewResult> {
	const raw = await api(`/api/v1/cashback/submissions/${encodeURIComponent(submissionId)}/review`, {
		method: 'POST',
		body: { decision, note: note ?? '' }
	});
	const refund = readField(raw, 'refund');
	if (!isRecord(refund)) return { refund: undefined };
	return {
		refund: {
			bundleKey: readString(refund, 'bundle_key'),
			amount: readNumber(refund, 'amount_cents') / CENTS_PER_DOLLAR,
			status: parseRefundStatus(readString(refund, 'status')) ?? 'pending'
		}
	};
}
