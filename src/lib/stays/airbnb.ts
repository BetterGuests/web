import { isRecord, readNumber, readString } from '#lib/api/json.ts';
import type { AirbnbPrice } from '#lib/stays/types.ts';

export function readAirbnb(value: unknown): AirbnbPrice | undefined {
	if (!isRecord(value)) return undefined;
	const url = readString(value, 'url');
	const nightlyCents = readNumber(value, 'nightly_cents');
	if (!url.startsWith('https://www.airbnb.com/rooms/') || nightlyCents <= 0) return undefined;
	return {
		url,
		nightlyCents,
		cleaningCents: readNumber(value, 'cleaning_cents'),
		guestFeeBps: readNumber(value, 'guest_fee_bps')
	};
}
