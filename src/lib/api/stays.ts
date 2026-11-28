import { api } from '#lib/api/api.ts';
import { isRecord, readBoolean, readField, readOptionalString, readString } from '#lib/api/json.ts';
import type { FetchOptions } from '#lib/api/types.ts';
import { checkoutOpensAt } from '#lib/trips/checkoutWindow.ts';
import type { ArrivalGuide, ArrivalGuideInput, StayPhase, TripStay } from '#lib/trips/types.ts';

const PHASES: readonly StayPhase[] = [
	'awaiting_confirmation',
	'upcoming',
	'arrival_ready',
	'check_in_open',
	'checked_in',
	'checked_out',
	'completed',
	'cancelled'
];

function parseStay(raw: unknown): TripStay {
	const arrival = readField(raw, 'arrival');
	const address = readField(raw, 'address');
	const phase = readString(raw, 'phase');
	return {
		bookingId: readString(raw, 'booking_id'),
		listingId: readString(raw, 'listing_id'),
		listingTitle: readString(raw, 'listing_title'),
		role: readString(raw, 'role') === 'host' ? 'host' : 'guest',
		phase: PHASES.find((known) => known === phase) ?? 'upcoming',
		startsOn: readString(raw, 'starts_on'),
		endsOn: readString(raw, 'ends_on'),
		checkInAt: readString(raw, 'check_in_at'),
		checkOutAt: readString(raw, 'check_out_at'),
		arrivalOpensAt: readString(raw, 'arrival_opens_at'),
		checkOutOpensAt:
			readOptionalString(raw, 'check_out_opens_at') ??
			checkoutOpensAt(readString(raw, 'check_out_at')),
		timeZone: readString(raw, 'time_zone'),
		checkedInAt: readOptionalString(raw, 'checked_in_at'),
		checkedOutAt: readOptionalString(raw, 'checked_out_at'),
		canCheckIn: readBoolean(raw, 'can_check_in'),
		canCheckOut: readBoolean(raw, 'can_check_out'),
		address: isRecord(address)
			? {
					line1: readString(address, 'line1'),
					line2: readString(address, 'line2'),
					city: readString(address, 'city'),
					region: readString(address, 'region'),
					postalCode: readString(address, 'postal_code'),
					countryCode: readString(address, 'country_code')
				}
			: undefined,
		arrival: isRecord(arrival)
			? {
					entryInstructions: readString(arrival, 'entry_instructions'),
					entryCode: readString(arrival, 'entry_code'),
					wifiName: readString(arrival, 'wifi_name'),
					wifiPassword: readString(arrival, 'wifi_password'),
					checkoutInstructions: readString(arrival, 'checkout_instructions')
				}
			: undefined
	};
}

const bookingPath = (bookingId: string) => `/api/v1/bookings/${encodeURIComponent(bookingId)}`;

export async function getStay(bookingId: string, options: FetchOptions = {}): Promise<TripStay> {
	return parseStay(await api(`${bookingPath(bookingId)}/stay`, options));
}

export async function moveStay(
	bookingId: string,
	step: 'check-in' | 'check-out'
): Promise<TripStay> {
	return parseStay(await api(`${bookingPath(bookingId)}/${step}`, { method: 'POST' }));
}

export async function leaveStay(bookingId: string, phase?: StayPhase): Promise<TripStay> {
	if (phase === 'check_in_open') await moveStay(bookingId, 'check-in');
	return moveStay(bookingId, 'check-out');
}

function parseGuide(raw: unknown): ArrivalGuide {
	return {
		listingTitle: readString(raw, 'listing_title'),
		saved: readBoolean(raw, 'saved'),
		checkInTime: readString(raw, 'check_in_time'),
		checkOutTime: readString(raw, 'check_out_time'),
		timeZone: readString(raw, 'time_zone'),
		entryInstructions: readString(raw, 'entry_instructions'),
		entryCode: readString(raw, 'entry_code'),
		wifiName: readString(raw, 'wifi_name'),
		wifiPassword: readString(raw, 'wifi_password'),
		checkoutInstructions: readString(raw, 'checkout_instructions')
	};
}

const guidePath = (listingId: string) =>
	`/api/v1/listings/${encodeURIComponent(listingId)}/arrival-guide`;

export async function getArrivalGuide(listingId: string): Promise<ArrivalGuide> {
	return parseGuide(await api(guidePath(listingId)));
}

export async function saveArrivalGuide(
	listingId: string,
	guide: ArrivalGuideInput
): Promise<ArrivalGuide> {
	const raw = await api(guidePath(listingId), {
		method: 'PUT',
		body: {
			check_in_time: guide.checkInTime,
			check_out_time: guide.checkOutTime,
			time_zone: guide.timeZone,
			entry_instructions: guide.entryInstructions,
			entry_code: guide.entryCode,
			wifi_name: guide.wifiName,
			wifi_password: guide.wifiPassword,
			checkout_instructions: guide.checkoutInstructions
		}
	});
	return parseGuide(raw);
}
