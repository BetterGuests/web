import {
	readArray,
	readBoolean,
	readNumber,
	readOptionalNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';

const STATUSES = ['asked', 'booked', 'cancelled', 'denied'] as const;

export type SiteBookingStatus = (typeof STATUSES)[number];

export interface BookingProof {
	readonly sentAt: string;
	readonly reservedAt?: string;
	readonly matchedBy: 'email' | 'name';
	readonly hostAgreed: boolean;
	readonly confirmationCode?: string;
	readonly pmsReservationId?: string;
}

export interface SiteBooking extends BookingProof {
	readonly id: string;
	readonly listingTitle: string;
	readonly startsOn: string;
	readonly endsOn: string;
	readonly status: SiteBookingStatus;
	readonly totalCents?: number;
	readonly cleaningCents?: number;
	readonly feeCents?: number;
	readonly feeStatus?: string;
	readonly dispute?: string;
}

export interface SentBooking {
	readonly id: string;
	readonly code: string;
	readonly listingTitle: string;
	readonly startsOn: string;
	readonly endsOn: string;
	readonly status: string;
	readonly confirmationCode?: string;
	readonly pmsReservationId?: string;
	readonly feeCents?: number;
	readonly feeStatus?: string;
}

export interface SiteBookings {
	readonly guestsSent: number;
	readonly bookings: readonly SiteBooking[];
	readonly sent: readonly SentBooking[];
}

export interface FeeDispute extends BookingProof {
	readonly id: string;
	readonly listingTitle: string;
	readonly startsOn: string;
	readonly endsOn: string;
	readonly totalCents?: number;
	readonly cleaningCents?: number;
	readonly feeCents?: number;
	readonly reason: string;
	readonly own: boolean;
}

export interface UnclearBooking {
	readonly id: string;
	readonly listingTitle: string;
	readonly startsOn: string;
	readonly endsOn: string;
	readonly confirmationCode?: string;
	readonly pmsReservationId?: string;
	readonly totalCents: number;
	readonly own: boolean;
}

export interface TeamBookings {
	readonly disputes: readonly FeeDispute[];
	readonly withoutCleaning: readonly UnclearBooking[];
}

export interface ProofLine {
	readonly label: string;
	readonly value: string;
}

export const MAX_DISPUTE_REASON = 1000;

function stay(json: unknown) {
	return {
		id: readString(json, 'id'),
		listingTitle: readString(json, 'listing_title'),
		startsOn: readString(json, 'starts_on'),
		endsOn: readString(json, 'ends_on'),
		confirmationCode: readOptionalString(json, 'confirmation_code'),
		pmsReservationId: readOptionalString(json, 'pms_reservation_id'),
		feeCents: readOptionalNumber(json, 'fee_cents')
	};
}

function proof(json: unknown) {
	return {
		sentAt: readString(json, 'sent_at'),
		reservedAt: readOptionalString(json, 'reserved_at'),
		matchedBy: readString(json, 'matched_by') === 'name' ? ('name' as const) : ('email' as const),
		hostAgreed: readBoolean(json, 'host_agreed'),
		totalCents: readOptionalNumber(json, 'total_cents'),
		cleaningCents: readOptionalNumber(json, 'cleaning_cents')
	};
}

function toSiteBooking(json: unknown): SiteBooking {
	const name = readString(json, 'status');
	const status = STATUSES.find((known) => known === name);
	if (!status) throw new Error(`unknown site booking status: ${name}`);
	return {
		...stay(json),
		...proof(json),
		status,
		feeStatus: readOptionalString(json, 'fee_status'),
		dispute: readOptionalString(json, 'dispute')
	};
}

export function toSiteBookings(json: unknown): SiteBookings {
	return {
		guestsSent: readNumber(json, 'guests_sent'),
		bookings: readArray(json, 'bookings').map(toSiteBooking),
		sent: readArray(json, 'sent').map((booking) => ({
			...stay(booking),
			code: readString(booking, 'code'),
			status: readString(booking, 'status'),
			feeStatus: readOptionalString(booking, 'fee_status')
		}))
	};
}

export function toTeamBookings(json: unknown): TeamBookings {
	return {
		disputes: readArray(json, 'disputes').map((dispute) => ({
			...stay(dispute),
			...proof(dispute),
			reason: readString(dispute, 'reason'),
			own: readBoolean(dispute, 'own')
		})),
		withoutCleaning: readArray(json, 'without_cleaning').map((booking) => ({
			...stay(booking),
			totalCents: readNumber(booking, 'total_cents'),
			own: readBoolean(booking, 'own')
		}))
	};
}

export function priceLines(
	booking: Pick<SiteBooking, 'totalCents' | 'cleaningCents'>,
	money: (cents: number) => string
): ProofLine[] {
	const { totalCents, cleaningCents } = booking;
	if (totalCents === undefined) return [];
	const total = { label: 'Guest paid', value: money(totalCents) };
	if (cleaningCents === undefined) return [total, { label: 'Cleaning fee', value: 'Not known' }];
	return [
		{ label: 'Stay price', value: money(totalCents - cleaningCents) },
		{ label: 'Cleaning fee', value: money(cleaningCents) },
		total
	];
}

export function toCleaningCents(input: string, totalCents: number): number | undefined {
	const typed = input.trim().replace(/^\$/, '');
	if (!/^\d+(\.\d{1,2})?$/.test(typed)) return undefined;
	const cents = Math.round(Number(typed) * 100);
	return cents < totalCents ? cents : undefined;
}

export function feeLine(
	booking: Pick<SiteBooking, 'status' | 'feeStatus' | 'totalCents'> & { readonly dispute?: string },
	fee: string | undefined
): string {
	if (booking.dispute === 'open') return `${fee ?? 'Our fee'}, we are checking this`;
	if (booking.status === 'denied') {
		return booking.feeStatus === 'reversed' ? 'Given back' : 'No fee';
	}
	if (booking.feeStatus === 'reversed') return 'Given back';
	if (booking.status === 'cancelled') return 'No fee';
	if (!fee) {
		return booking.totalCents === undefined
			? 'Waiting for the price'
			: 'Waiting for the cleaning fee';
	}
	return booking.feeStatus === 'failed' ? `${fee}, your card did not work` : fee;
}

export function question(booking: Pick<SiteBooking, 'matchedBy'>): string {
	return booking.matchedBy === 'name'
		? 'We sent you a guest. A guest with the same name booked the same dates on your site.'
		: 'We sent you a guest. A guest with the same email booked, but we cannot see when.';
}

function moment(iso: string): string {
	return new Date(iso).toLocaleString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		hour: 'numeric',
		minute: '2-digit'
	});
}

export function proofLines(booking: BookingProof): ProofLine[] {
	const same = booking.matchedBy === 'name' ? 'Name and dates' : 'Email and place';
	return [
		{ label: 'We sent the guest', value: moment(booking.sentAt) },
		...(booking.reservedAt ? [{ label: 'They booked', value: moment(booking.reservedAt) }] : []),
		{ label: 'What matched', value: booking.hostAgreed ? `${same}, and the host said yes` : same },
		...numberLines(booking)
	];
}

export function numberLines(
	booking: Pick<BookingProof, 'confirmationCode' | 'pmsReservationId'>
): ProofLine[] {
	const { confirmationCode, pmsReservationId } = booking;
	return [
		...(confirmationCode ? [{ label: 'Confirmation code', value: confirmationCode }] : []),
		...(pmsReservationId ? [{ label: 'Booking number', value: pmsReservationId }] : [])
	];
}
