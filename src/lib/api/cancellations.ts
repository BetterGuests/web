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
import type { CancellationOptions, StayReport } from '#lib/trips/types.ts';

function parseReport(raw: unknown): StayReport {
	return {
		bookingId: readString(raw, 'booking_id'),
		listingTitle: readString(raw, 'listing_title'),
		details: readString(raw, 'details'),
		amountCents: readNumber(raw, 'amount_cents'),
		resolved: readString(raw, 'status') === 'resolved',
		refundCents: readNumber(raw, 'refund_cents'),
		note: readString(raw, 'note'),
		createdAt: readString(raw, 'created_at')
	};
}

function parseOptions(raw: unknown): CancellationOptions {
	const cancellation = readField(raw, 'cancellation');
	const report = readField(raw, 'report');
	const cancelledBy = readString(cancellation, 'cancelled_by');
	return {
		role: readString(raw, 'role') === 'host' ? 'host' : 'guest',
		canCancel: readBoolean(raw, 'can_cancel'),
		amountCents: readNumber(raw, 'amount_cents'),
		refundCents: readNumber(raw, 'refund_cents'),
		currency: readString(raw, 'currency', 'usd'),
		freeUntil: readOptionalString(raw, 'free_until'),
		canReport: readBoolean(raw, 'can_report'),
		reportClosesAt: readOptionalString(raw, 'report_closes_at'),
		cancellation: isRecord(cancellation)
			? {
					cancelledBy: cancelledBy === 'host' || cancelledBy === 'expired' ? cancelledBy : 'guest',
					refundCents: readNumber(cancellation, 'refund_cents'),
					refunded: readString(cancellation, 'refund_status') === 'succeeded'
				}
			: undefined,
		report: isRecord(report) ? parseReport(report) : undefined
	};
}

const bookingPath = (bookingId: string) => `/api/v1/bookings/${encodeURIComponent(bookingId)}`;

export async function getCancellationOptions(bookingId: string): Promise<CancellationOptions> {
	return parseOptions(await api(`${bookingPath(bookingId)}/cancellation`));
}

export async function cancelStay(
	bookingId: string,
	refundCents: number
): Promise<CancellationOptions> {
	const raw = await api(`${bookingPath(bookingId)}/cancellation`, {
		method: 'POST',
		body: { refund_cents: refundCents }
	});
	return parseOptions(raw);
}

export async function reportProblem(
	bookingId: string,
	details: string
): Promise<CancellationOptions> {
	const raw = await api(`${bookingPath(bookingId)}/report`, { method: 'POST', body: { details } });
	return parseOptions(raw);
}

export async function listOpenReports(): Promise<StayReport[]> {
	return readArray(await api('/api/v1/admin/stay-reports'), 'reports').map(parseReport);
}

export async function decideReport(
	bookingId: string,
	refundCents: number,
	note: string
): Promise<void> {
	await api(`/api/v1/admin/stay-reports/${encodeURIComponent(bookingId)}/decision`, {
		method: 'POST',
		body: { refund_cents: refundCents, note }
	});
}
