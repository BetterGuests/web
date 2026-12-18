import { api, failureOf } from '#lib/api/api.ts';
import {
	parseChannexConnection,
	parseChannexConnections,
	type ChannexConnection
} from '#lib/stays/channex.ts';

const NOT_FOUND = 404;

const connectionPath = (listingId: string) =>
	`/api/v1/listings/${encodeURIComponent(listingId)}/channex`;

/** Null while Channex is switched off on the server. */
export async function listChannexConnections(): Promise<ChannexConnection[] | null> {
	try {
		return parseChannexConnections(await api('/api/v1/hosting/channex'));
	} catch (error) {
		if (failureOf(error).status === NOT_FOUND) return null;
		throw error;
	}
}

export async function connectChannex(listingId: string): Promise<ChannexConnection> {
	return parseChannexConnection(await api(connectionPath(listingId), { method: 'POST' }));
}

export async function disconnectChannex(listingId: string): Promise<ChannexConnection> {
	return parseChannexConnection(await api(connectionPath(listingId), { method: 'DELETE' }));
}

export async function openChannexDates(listingId: string): Promise<void> {
	await api(`${connectionPath(listingId)}/dates`, { method: 'DELETE' });
}
