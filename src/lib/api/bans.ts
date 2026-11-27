import type { SuspendedBooking } from '#lib/admin/bans.ts';
import { api } from '#lib/api/api.ts';
import { readArray, readBoolean, readNumber, readString } from '#lib/api/json.ts';

export interface AccountBan {
	readonly id: string;
	readonly accountId: string;
	readonly name: string;
	readonly reason: string;
	readonly bannedAt: string;
	readonly bookings: readonly SuspendedBooking[];
}

function parseBooking(raw: unknown): SuspendedBooking {
	return {
		id: readString(raw, 'id'),
		listingTitle: readString(raw, 'listing_title'),
		bannedIsHost: readBoolean(raw, 'banned_is_host'),
		startsOn: readString(raw, 'starts_on'),
		endsOn: readString(raw, 'ends_on'),
		status: readString(raw, 'status'),
		paidCents: readNumber(raw, 'paid_cents')
	};
}

export async function listBans(): Promise<AccountBan[]> {
	return readArray(await api('/api/v1/admin/bans'), 'bans').map((raw) => ({
		id: readString(raw, 'id'),
		accountId: readString(raw, 'account_id'),
		name: readString(raw, 'name', 'Member'),
		reason: readString(raw, 'reason'),
		bannedAt: readString(raw, 'banned_at'),
		bookings: readArray(raw, 'bookings').map(parseBooking)
	}));
}

export async function banAccount(accountId: string, reason: string): Promise<void> {
	await api('/api/v1/admin/bans', { method: 'POST', body: { account_id: accountId, reason } });
}

export async function liftBan(banId: string): Promise<void> {
	await api(`/api/v1/admin/bans/${encodeURIComponent(banId)}/lift`, { method: 'POST' });
}

export async function cancelSuspendedBooking(bookingId: string): Promise<void> {
	await api(`/api/v1/admin/bookings/${encodeURIComponent(bookingId)}/cancellation`, {
		method: 'POST'
	});
}
