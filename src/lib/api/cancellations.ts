import { api } from '#lib/api/api.ts';
import { popularListingsPath } from '#lib/api/popularListingsPath.ts';
import {
	isRecord,
	readArray,
	readBoolean,
	readField,
	readNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';
import type {
	AdminListing,
	CancellationOptions,
	PopularListing,
	StayReport,
	TeamStayReport
} from '#lib/trips/types.ts';
import { parseCancelledBy } from '#lib/trips/cancellation.ts';

function parseReport(raw: unknown): StayReport {
	return {
		bookingId: readString(raw, 'booking_id'),
		listingTitle: readString(raw, 'listing_title'),
		details: readString(raw, 'details'),
		amountCents: readNumber(raw, 'amount_cents'),
		resolved: readString(raw, 'status') === 'resolved',
		refundFailed: readString(raw, 'refund_status') === 'failed',
		refundCents: readNumber(raw, 'refund_cents'),
		note: readString(raw, 'note'),
		createdAt: readString(raw, 'created_at')
	};
}

function parseTeamReport(raw: unknown): TeamStayReport {
	return {
		...parseReport(raw),
		guestName: readString(raw, 'guest_name', 'Guest'),
		hostName: readString(raw, 'host_name', 'Host'),
		cleaningFeeCents: readNumber(raw, 'cleaning_fee_cents'),
		canDecide: readBoolean(raw, 'can_decide'),
		resolvedAt: readOptionalString(raw, 'resolved_at')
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
		cleaningFeeCents: readNumber(raw, 'cleaning_fee_cents'),
		refundCents: readNumber(raw, 'refund_cents'),
		currency: readString(raw, 'currency', 'usd'),
		freeUntil: readOptionalString(raw, 'free_until'),
		canReport: readBoolean(raw, 'can_report'),
		reportClosesAt: readOptionalString(raw, 'report_closes_at'),
		cancellation: isRecord(cancellation)
			? {
					cancelledBy: parseCancelledBy(cancelledBy),
					refundCents: readNumber(cancellation, 'refund_cents'),
					refunded: ['succeeded', 'returned'].includes(readString(cancellation, 'refund_status')),
					refundReturned: readString(cancellation, 'refund_status') === 'returned',
					refundFailed: readString(cancellation, 'refund_status') === 'failed'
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

export async function listStayReports(status: 'open' | 'resolved'): Promise<TeamStayReport[]> {
	const json = await api(`/api/v1/admin/stay-reports?status=${status}`);
	return readArray(json, 'reports').map(parseTeamReport);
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

export async function listAdminListings(): Promise<AdminListing[]> {
	return readArray(await api('/api/v1/admin/listings'), 'listings').map((raw) => ({
		listingId: readString(raw, 'listing_id'),
		hostId: readString(raw, 'host_id'),
		title: readString(raw, 'title'),
		hostName: readString(raw, 'host_name', 'Host'),
		city: readString(raw, 'city'),
		paused: readBoolean(raw, 'paused'),
		takenDown: readBoolean(raw, 'taken_down'),
		reason: readString(raw, 'reason'),
		hostCancellations: readNumber(raw, 'host_cancellations'),
		coverPhotoUrl: readString(raw, 'cover_photo_url')
	}));
}

export async function listPopularListings(
	cities: readonly string[] = [],
	signal?: AbortSignal
): Promise<PopularListing[]> {
	return readArray(await api(popularListingsPath(cities), { signal }), 'listings').map((raw) => ({
		listingId: readString(raw, 'listing_id'),
		title: readString(raw, 'title'),
		hostName: readString(raw, 'host_name', 'Host'),
		city: readString(raw, 'city'),
		bookings: readNumber(raw, 'bookings'),
		reviews: readNumber(raw, 'reviews'),
		rating: readNumber(raw, 'rating'),
		coverPhotoUrl: readString(raw, 'cover_photo_url')
	}));
}

const pausePath = (listingId: string) =>
	`/api/v1/admin/listings/${encodeURIComponent(listingId)}/pause`;

export async function pauseListing(listingId: string, reason: string): Promise<void> {
	await api(pausePath(listingId), { method: 'POST', body: { reason } });
}

export async function unpauseListing(listingId: string): Promise<void> {
	await api(pausePath(listingId), { method: 'DELETE' });
}
