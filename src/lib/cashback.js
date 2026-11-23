import { api } from '#lib/api.js';

export const BUNDLE_AMOUNT = 50;

const CENTS_PER_DOLLAR = 100;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const HTTP_UNAVAILABLE = 503;
const EXTENSION_TYPES = {
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	webp: 'image/webp',
	heic: 'image/heic',
	heif: 'image/heic'
};
const ALLOWED_TYPES = new Set(Object.values(EXTENSION_TYPES));

/**
 * @typedef {'todo' | 'checking' | 'approved' | 'retake'} TaskStatus
 * @typedef {'pending' | 'succeeded' | 'failed'} RefundStatus
 * @typedef {Object} CashbackTask
 * @property {string} key
 * @property {string} label
 * @property {string} hint
 * @property {TaskStatus} status
 * @property {string} [note]
 * @property {string} [photoUrl]
 * @property {string} [submissionId]
 *
 * @typedef {Object} CashbackBundle
 * @property {string} key
 * @property {string} label
 * @property {number} amount
 * @property {TaskStatus} status
 * @property {RefundStatus} [refundStatus]
 * @property {CashbackTask[]} tasks
 *
 * @typedef {Object} CashbackTrip
 * @property {string} id
 * @property {boolean} verified
 * @property {boolean} canEarn
 * @property {number} earned
 * @property {CashbackBundle[]} bundles
 *
 * @typedef {Object} Refund
 * @property {string} bundleKey
 * @property {number} amount
 * @property {RefundStatus} status
 */

/**
 * @param {any} raw
 * @returns {CashbackTask}
 */
function mapTask(raw) {
	return {
		key: raw.key,
		label: raw.label,
		hint: raw.hint,
		status: raw.status,
		note: raw.note || undefined,
		photoUrl: raw.photo_url || undefined,
		submissionId: raw.submission_id || undefined
	};
}

/**
 * @param {any} raw
 * @returns {CashbackBundle}
 */
function mapBundle(raw) {
	return {
		key: raw.key,
		label: raw.label,
		amount: raw.amount_cents / CENTS_PER_DOLLAR,
		status: raw.status,
		refundStatus: raw.refund_status || undefined,
		tasks: (raw.tasks ?? []).map(mapTask)
	};
}

/**
 * @param {string} id
 * @param {{ fetch?: typeof fetch }} [options]
 * @returns {Promise<CashbackTrip>}
 */
export async function getCashbackTrip(id, options = {}) {
	const raw = await api(`/api/v1/bookings/${encodeURIComponent(id)}/cashback`, {
		fetch: options.fetch
	});
	return {
		id,
		verified: Boolean(raw.verified),
		canEarn: Boolean(raw.can_earn),
		earned: (raw.earned_cents ?? 0) / CENTS_PER_DOLLAR,
		bundles: (raw.bundles ?? []).map(mapBundle)
	};
}

/**
 * @typedef {Object} HostBooking
 * @property {string} id
 * @property {string} guestId
 * @property {string} listingTitle
 * @property {number} earned
 * @property {CashbackBundle[]} bundles
 *
 * @typedef {Object} PendingSubmission
 * @property {string} id
 * @property {string} bookingId
 * @property {string} taskLabel
 * @property {string} listingTitle
 * @property {string} photoUrl
 * @property {string} createdAt
 */

/**
 * @param {string} id
 * @param {{ fetch?: typeof fetch }} [options]
 * @returns {Promise<HostBooking>}
 */
export async function getHostBooking(id, options = {}) {
	const raw = await api(`/api/v1/hosting/bookings/${encodeURIComponent(id)}/cashback`, {
		fetch: options.fetch
	});
	return {
		id,
		guestId: raw.guest_id,
		listingTitle: raw.listing_title,
		earned: (raw.earned_cents ?? 0) / CENTS_PER_DOLLAR,
		bundles: (raw.bundles ?? []).map(mapBundle)
	};
}

/**
 * @param {{ fetch?: typeof fetch }} [options]
 * @returns {Promise<PendingSubmission[]>}
 */
export async function getPendingSubmissions(options = {}) {
	const raw = await api('/api/v1/hosting/cashback/pending', { fetch: options.fetch });
	return (raw?.submissions ?? []).map((/** @type {any} */ item) => ({
		id: item.submission.id,
		bookingId: item.submission.booking_id,
		taskLabel: item.task_label,
		listingTitle: item.listing_title,
		photoUrl: item.submission.photo_url,
		createdAt: item.submission.created_at
	}));
}

/**
 * @param {File} file
 * @returns {string}
 */
export function photoContentType(file) {
	const type = file.type === 'image/heif' ? 'image/heic' : file.type;
	if (ALLOWED_TYPES.has(type)) return type;
	const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
	return /** @type {Record<string, string>} */ (EXTENSION_TYPES)[extension] ?? '';
}

/**
 * @param {File} file
 * @returns {string}
 */
export function photoProblem(file) {
	if (!photoContentType(file)) return 'Use a JPEG, PNG, WebP or HEIC photo.';
	if (file.size > MAX_PHOTO_BYTES) return 'That photo is too big. Pick one under 10 MB.';
	if (file.size === 0) return 'That photo is empty. Pick another.';
	return '';
}

/**
 * @param {File} file
 * @returns {boolean}
 */
export function canPreviewPhoto(file) {
	return photoContentType(file) !== 'image/heic';
}

/**
 * @param {string} bookingId
 * @param {string} taskKey
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function uploadPhoto(bookingId, taskKey, file) {
	const contentType = photoContentType(file);
	const slot = await api(
		`/api/v1/bookings/${encodeURIComponent(bookingId)}/cashback/tasks/${encodeURIComponent(taskKey)}/photo-upload`,
		{ method: 'POST', body: { content_type: contentType, size_bytes: file.size } }
	);
	let response;
	try {
		response = await fetch(slot.upload_url, {
			method: 'PUT',
			headers: { 'Content-Type': slot.content_type ?? contentType },
			body: file
		});
	} catch {
		throw new UploadError();
	}
	if (!response.ok) throw new UploadError();
	return slot.photo_key;
}

export class UploadError extends Error {
	constructor() {
		super('The photo did not upload. Try again.');
		this.name = 'UploadError';
		this.status = 0;
	}
}

/**
 * @param {string} bookingId
 * @param {string} taskKey
 * @param {File} photo
 */
export async function submitTaskPhoto(bookingId, taskKey, photo) {
	const photoKey = await uploadPhoto(bookingId, taskKey, photo);
	return api(
		`/api/v1/bookings/${encodeURIComponent(bookingId)}/cashback/tasks/${encodeURIComponent(taskKey)}/photo`,
		{ method: 'POST', body: { photo_key: photoKey } }
	);
}

/**
 * @param {string} submissionId
 * @param {'approve' | 'retake'} decision
 * @param {string} [note]
 * @returns {Promise<{ refund?: Refund }>}
 */
export async function reviewSubmission(submissionId, decision, note) {
	const raw = await api(`/api/v1/cashback/submissions/${encodeURIComponent(submissionId)}/review`, {
		method: 'POST',
		body: { decision, note: note ?? '' }
	});
	return {
		refund: raw?.refund
			? {
					bundleKey: raw.refund.bundle_key,
					amount: raw.refund.amount_cents / CENTS_PER_DOLLAR,
					status: raw.refund.status
				}
			: undefined
	};
}

/** @param {number} amount */
export function formatMoney(amount) {
	const whole = Number.isInteger(amount);
	return amount.toLocaleString('en-US', {
		style: 'currency',
		currency: 'USD',
		minimumFractionDigits: whole ? 0 : 2,
		maximumFractionDigits: 2
	});
}

/** @param {CashbackBundle} bundle */
export function isBundleDone(bundle) {
	return bundle.tasks.every((t) => t.status === 'approved');
}

/**
 * @param {CashbackBundle} bundle
 * @returns {TaskStatus}
 */
export function bundleStatus(bundle) {
	if (isBundleDone(bundle)) return 'approved';
	if (bundle.tasks.some((t) => t.status === 'checking')) return 'checking';
	if (bundle.tasks.some((t) => t.status === 'retake')) return 'retake';
	return 'todo';
}

/** @param {{ amount: number, status?: RefundStatus }} refund */
export function refundLine({ amount, status }) {
	const money = formatMoney(amount);
	if (status === 'succeeded') return `${money} sent to your card`;
	if (status === 'failed') return `${money} refund did not go through`;
	if (status === 'pending') return `${money} on its way to your card`;
	return '';
}

/** @param {unknown} error */
export function describeError(error) {
	const { status, message } = /** @type {{ status?: number, message?: string }} */ (error ?? {});
	if (status === HTTP_UNAVAILABLE) return 'Photo upload is not ready yet. Try again later.';
	if (status === 401) return 'Please sign in to see this.';
	if (status === 404) return 'We could not find this booking.';
	if (status === 403) return 'You do not have access to this.';
	if (!message || (status ?? 0) >= 500) return 'Something went wrong. Try again.';
	return message;
}
