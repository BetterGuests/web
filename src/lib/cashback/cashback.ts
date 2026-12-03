import { api } from '#lib/api/api.ts';
import {
	readArray,
	readBoolean,
	readField,
	readNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';
import { uploadPhoto } from '#lib/cashback/photos.ts';
import type {
	CashbackRefund,
	CashbackBundle,
	CashbackMoney,
	CashbackTask,
	CashbackTrip,
	FetchOptions,
	HostBooking,
	PhotoAccess,
	PhotoReason,
	PhotoState,
	PendingSubmission,
	ReviewDecision,
	SettlementStatus,
	TaskStatus
} from '#lib/cashback/types.ts';

const CENTS_PER_DOLLAR = 100;
const TASK_STATUSES: readonly TaskStatus[] = ['todo', 'checking', 'approved', 'rejected'];
const SETTLEMENT_STATUSES: readonly SettlementStatus[] = [
	'processing',
	'awaiting_host',
	'blocked',
	'settled'
];

const CASHBACK_REFUNDS: readonly CashbackRefund[] = ['pending', 'succeeded', 'failed', 'returned'];

function parseTaskStatus(value: string): TaskStatus {
	if (value === 'retake') return 'rejected';
	return TASK_STATUSES.find((status) => status === value) ?? 'todo';
}

function mapMoney(raw: unknown): CashbackMoney {
	const settlement = readOptionalString(raw, 'settlement_status');
	return {
		earned: readNumber(raw, 'earned_cents') / CENTS_PER_DOLLAR,
		expected: readNumber(raw, 'expected_cents') / CENTS_PER_DOLLAR,
		cap: readNumber(raw, 'cap_cents') / CENTS_PER_DOLLAR,
		cleaningFee: readNumber(raw, 'cleaning_fee_cents') / CENTS_PER_DOLLAR,
		photosOpenAt: readString(raw, 'photos_open_at'),
		photosCloseAt: readString(raw, 'photos_close_at'),
		settlesAt: readString(raw, 'settles_at'),
		settlement: SETTLEMENT_STATUSES.find((status) => status === settlement),
		cashbackRefund: CASHBACK_REFUNDS.find(
			(status) => status === readOptionalString(raw, 'cashback_refund')
		)
	};
}

const PHOTO_STATES: readonly PhotoState[] = ['not_eligible', 'before_checkout', 'open', 'closed'];
const PHOTO_REASONS: readonly PhotoReason[] = ['verification_required', 'not_paid', 'no_chores'];

export function mapPhotoAccess(raw: unknown): PhotoAccess | undefined {
	const photos = readField(raw, 'photos');
	const state = PHOTO_STATES.find((value) => value === readString(photos, 'state'));
	if (!state) return undefined;
	return {
		state,
		reason: PHOTO_REASONS.find((value) => value === readOptionalString(photos, 'reason')),
		checkedOut: readBoolean(photos, 'checked_out'),
		submitted: readBoolean(photos, 'submitted')
	};
}

function mapTask(raw: unknown): CashbackTask {
	const shareCents = readNumber(raw, 'share_cents');
	return {
		share: shareCents > 0 ? shareCents / CENTS_PER_DOLLAR : undefined,
		key: readString(raw, 'key'),
		label: readString(raw, 'label'),
		hint: readString(raw, 'hint'),
		instructions: readOptionalString(raw, 'instructions'),
		exampleUrl: readOptionalString(raw, 'example_url'),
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
		guestName: readString(item, 'guest_name'),
		startsOn: readString(item, 'starts_on'),
		endsOn: readString(item, 'ends_on'),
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
		photos: mapPhotoAccess(raw),
		...mapMoney(raw),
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
		...mapMoney(raw),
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
): Promise<void> {
	await api(`/api/v1/cashback/submissions/${encodeURIComponent(submissionId)}/review`, {
		method: 'POST',
		body: { decision, note: note ?? '' }
	});
}
