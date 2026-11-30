import { readArray, readNumber, readString } from '../api/json.ts';

export interface CalendarFeed {
	id: string;
	name: string;
	lastSyncedAt: string;
	lastError: string;
	blockedNights: number;
}

export interface BlockedDates {
	id?: string;
	feedName: string;
	startsOn: string;
	endsOn: string;
}

export interface CalendarSyncOverview {
	exportToken: string;
	feeds: CalendarFeed[];
	blocks: BlockedDates[];
	conflicts: BlockedDates[];
}

const parseBlocks = (raw: unknown, key: string): BlockedDates[] =>
	readArray(raw, key).map((entry) => ({
		id: readString(entry, 'id'),
		feedName: readString(entry, 'feed_name'),
		startsOn: readString(entry, 'starts_on'),
		endsOn: readString(entry, 'ends_on')
	}));

export function parseCalendarSync(raw: unknown): CalendarSyncOverview {
	return {
		exportToken: readString(raw, 'export_token'),
		feeds: readArray(raw, 'feeds').map((entry) => ({
			id: readString(entry, 'id'),
			name: readString(entry, 'name'),
			lastSyncedAt: readString(entry, 'last_synced_at'),
			lastError: readString(entry, 'last_error'),
			blockedNights: readNumber(entry, 'blocked_nights')
		})),
		blocks: parseBlocks(raw, 'blocks'),
		conflicts: parseBlocks(raw, 'conflicts')
	};
}

export const ownBlocks = (blocks: readonly BlockedDates[]) => blocks.filter((block) => block.id);

export const exportPath = (token: string) => `/api/v1/calendars/${encodeURIComponent(token)}.ics`;

const MINUTE_MS = 60_000;
const HOUR_MINUTES = 60;
const DAY_HOURS = 24;

const counted = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'}`;

export function syncedAgo(syncedAt: string, now: number = Date.now()): string {
	const then = Date.parse(syncedAt);
	if (Number.isNaN(then)) return 'Not synced yet';
	const minutes = Math.max(0, Math.floor((now - then) / MINUTE_MS));
	if (minutes < 1) return 'Synced just now';
	if (minutes < HOUR_MINUTES) return `Synced ${counted(minutes, 'minute')} ago`;
	const hours = Math.floor(minutes / HOUR_MINUTES);
	if (hours < DAY_HOURS) return `Synced ${counted(hours, 'hour')} ago`;
	return `Synced ${counted(Math.floor(hours / DAY_HOURS), 'day')} ago`;
}

export function feedNote(feed: CalendarFeed, now: number = Date.now()): string {
	const synced = syncedAgo(feed.lastSyncedAt, now);
	if (feed.lastError) return `${synced}. Last try failed: ${feed.lastError}.`;
	return `${synced} · ${counted(feed.blockedNights, 'night')} blocked`;
}

export function dateSpan({ startsOn, endsOn }: BlockedDates): string {
	const show = (value: string) =>
		new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			timeZone: 'UTC'
		});
	return `${show(startsOn)} to ${show(endsOn)}`;
}
