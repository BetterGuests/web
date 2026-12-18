import { readArray, readField, readOptionalString, readString } from '#lib/api/json.ts';

export type ChannexStatus = 'waiting' | 'connected' | 'disconnected';

export interface ChannexConnection {
	readonly listingId: string;
	readonly status: ChannexStatus;
	readonly code: string;
	readonly testedAt: string | null;
	readonly lastUpdateAt: string | null;
	readonly problem: string;
}

const STATUSES: readonly ChannexStatus[] = ['waiting', 'connected', 'disconnected'];
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

function parseConnection(raw: unknown): ChannexConnection | null {
	const listingId = readString(raw, 'listing_id');
	const status = STATUSES.find((known) => known === readField(raw, 'status'));
	if (!listingId || !status) return null;
	return {
		listingId,
		status,
		code: readString(raw, 'code'),
		testedAt: readOptionalString(raw, 'tested_at') ?? null,
		lastUpdateAt: readOptionalString(raw, 'last_update_at') ?? null,
		problem: readString(raw, 'problem')
	};
}

export function parseChannexConnections(json: unknown): ChannexConnection[] {
	return readArray(json, 'connections')
		.map(parseConnection)
		.filter((connection) => connection !== null);
}

export function parseChannexConnection(json: unknown): ChannexConnection {
	const connection = parseConnection(readField(json, 'connection'));
	if (!connection) throw new Error('We could not read this connection. Reload the page.');
	return connection;
}

function count(amount: number, unit: string): string {
	return `${String(amount)} ${unit}${amount === 1 ? '' : 's'} ago`;
}

function ago(time: string, now: number): string {
	const elapsed = now - Date.parse(time);
	if (Number.isNaN(elapsed) || elapsed < MINUTE_MS) return 'just now';
	if (elapsed < HOUR_MS) return count(Math.floor(elapsed / MINUTE_MS), 'minute');
	if (elapsed < DAY_MS) return count(Math.floor(elapsed / HOUR_MS), 'hour');
	return count(Math.floor(elapsed / DAY_MS), 'day');
}

export function channexSummary(connection: ChannexConnection | undefined, now: number): string {
	if (!connection) return 'Not connected';
	if (connection.status === 'disconnected') return 'Disconnected. Closed dates are still closed.';
	if (connection.problem) return 'Needs attention';
	if (connection.lastUpdateAt) return `Updated ${ago(connection.lastUpdateAt, now)}`;
	return connection.testedAt
		? 'Code accepted. Waiting for prices and dates.'
		: 'Waiting for your property system';
}

export function withConnection(
	connections: readonly ChannexConnection[],
	changed: ChannexConnection
): ChannexConnection[] {
	return [...connections.filter((entry) => entry.listingId !== changed.listingId), changed];
}
