import { api } from '#lib/api/api.ts';
import {
	readArray,
	readBoolean,
	readNumber,
	readOptionalNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';
import type { FetchOptions } from '#lib/api/types.ts';

export type BookingStatus =
	'awaiting_payment' | 'requested' | 'declined' | 'confirmed' | 'cancelled' | 'completed';

export type PaymentState =
	| 'finish_paying'
	| 'card_held'
	| 'charging'
	| 'paid'
	| 'failed'
	| 'releasing_hold'
	| 'hold_released'
	| 'not_finished'
	| 'refund_due';

export type BookingRole = 'guest' | 'host';

export interface BookingDetail {
	readonly id: string;
	readonly listingId: string;
	readonly status: BookingStatus;
	readonly role: BookingRole;
	readonly startsOn: string;
	readonly endsOn: string;
	readonly nights: number;
	readonly nightlyPriceCents: number;
	readonly stayCents: number;
	readonly stayBeforeDiscountCents?: number;
	readonly discountPercent?: number;
	readonly discountCents?: number;
	readonly guestTier?: string;
	readonly totalCents: number;
	readonly currency: string;
	readonly listingTitle: string;
	readonly listingPlace: string;
	readonly hostName: string;
	readonly hostAvatarUrl?: string;
	readonly guestId?: string;
	readonly guestName: string;
	readonly guestAvatarUrl?: string;
	readonly guestVerified: boolean;
	readonly verificationLevel: string;
	readonly createdAt: string;
	readonly declineReason?: string;
	readonly payment?: PaymentState;
}

const STATUSES: readonly BookingStatus[] = [
	'awaiting_payment',
	'requested',
	'declined',
	'confirmed',
	'cancelled',
	'completed'
];

const PAYMENT_STATES: readonly PaymentState[] = [
	'finish_paying',
	'card_held',
	'charging',
	'paid',
	'failed',
	'releasing_hold',
	'hold_released',
	'not_finished',
	'refund_due'
];

function parseStatus(value: string): BookingStatus {
	return STATUSES.find((status) => status === value) ?? 'requested';
}

function dateOnly(value: string): string {
	return value.slice(0, 10);
}

export function parseBooking(raw: unknown): BookingDetail {
	const place = [readString(raw, 'listing_city'), readString(raw, 'listing_region')]
		.filter(Boolean)
		.join(', ');
	return {
		id: readString(raw, 'id'),
		listingId: readString(raw, 'listing_id'),
		status: parseStatus(readString(raw, 'status')),
		role: readString(raw, 'role') === 'host' ? 'host' : 'guest',
		startsOn: dateOnly(readString(raw, 'starts_on')),
		endsOn: dateOnly(readString(raw, 'ends_on')),
		nights: readNumber(raw, 'nights'),
		nightlyPriceCents: readNumber(raw, 'nightly_price_cents'),
		stayCents: readNumber(
			raw,
			'stay_cents',
			readNumber(raw, 'nights') * readNumber(raw, 'nightly_price_cents')
		),
		stayBeforeDiscountCents: readOptionalNumber(raw, 'stay_before_discount_cents'),
		discountPercent: readOptionalNumber(raw, 'discount_percent'),
		discountCents: readOptionalNumber(raw, 'discount_cents'),
		guestTier: readOptionalString(raw, 'guest_tier'),
		totalCents: readNumber(raw, 'total_cents'),
		currency: readString(raw, 'currency', 'USD'),
		listingTitle: readString(raw, 'listing_title'),
		listingPlace: place,
		hostName: readString(raw, 'host_name', 'Your host'),
		hostAvatarUrl: readOptionalString(raw, 'host_avatar_url'),
		guestId: readOptionalString(raw, 'guest_id'),
		guestName: readString(raw, 'guest_name', 'A guest'),
		guestAvatarUrl: readOptionalString(raw, 'guest_avatar_url'),
		guestVerified: readBoolean(raw, 'guest_verified'),
		verificationLevel: readString(raw, 'verification_level'),
		createdAt: readString(raw, 'created_at'),
		declineReason: readOptionalString(raw, 'decline_reason'),
		payment: PAYMENT_STATES.find((state) => state === readOptionalString(raw, 'payment'))
	};
}

export async function getBooking(id: string, options: FetchOptions = {}): Promise<BookingDetail> {
	return parseBooking(await api(`/api/v1/bookings/${encodeURIComponent(id)}`, options));
}

export async function listMyBookings(options: FetchOptions = {}): Promise<BookingDetail[]> {
	const raw = await api('/api/v1/bookings', options);
	return readArray(raw, 'bookings').map(parseBooking);
}

export async function listHostRequests(options: FetchOptions = {}): Promise<BookingDetail[]> {
	const raw = await api('/api/v1/hosting/booking-requests', options);
	return readArray(raw, 'bookings').map(parseBooking);
}

export type BookingAction = 'cancel' | 'approve' | 'decline';

const ACTION_PATHS: Record<BookingAction, (id: string) => string> = {
	cancel: (id) => `/api/v1/bookings/${id}/cancel`,
	approve: (id) => `/api/v1/hosting/bookings/${id}/approve`,
	decline: (id) => `/api/v1/hosting/bookings/${id}/decline`
};

export async function actOnBooking(
	id: string,
	action: BookingAction,
	reason?: string
): Promise<BookingDetail> {
	const raw = await api(ACTION_PATHS[action](encodeURIComponent(id)), {
		method: 'POST',
		body: reason ? { reason } : undefined
	});
	return parseBooking(raw);
}

export async function continueCheckout(id: string): Promise<string> {
	const raw = await api(`/api/v1/bookings/${encodeURIComponent(id)}/checkout`, { method: 'POST' });
	return readString(raw, 'checkout_url');
}

export function formatMoney(cents: number, currency: string): string {
	const whole = cents % 100 === 0;
	return (cents / 100).toLocaleString('en-US', {
		style: 'currency',
		currency: currency.toUpperCase(),
		minimumFractionDigits: whole ? 0 : 2,
		maximumFractionDigits: 2
	});
}

export function formatDay(isoDate: string): string {
	const [year = 0, month = 1, day = 1] = isoDate.split('-').map(Number);
	return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		timeZone: 'UTC'
	});
}

export function formatRange(startsOn: string, endsOn: string): string {
	return `${formatDay(startsOn)} to ${formatDay(endsOn)}`;
}
