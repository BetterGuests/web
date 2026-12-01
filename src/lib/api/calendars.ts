import { api } from '#lib/api/api.ts';
import { parseCalendarSync, type CalendarSyncOverview } from '#lib/stays/calendarSync.ts';

const base = (listingId: string) =>
	`/api/v1/listings/${encodeURIComponent(listingId)}/calendar-sync`;

const feedPath = (listingId: string, feedId: string) =>
	`${base(listingId)}/feeds/${encodeURIComponent(feedId)}`;

export async function getCalendarSync(listingId: string): Promise<CalendarSyncOverview> {
	return parseCalendarSync(await api(base(listingId)));
}

export async function addCalendarFeed(
	listingId: string,
	name: string,
	url: string
): Promise<CalendarSyncOverview> {
	const body = { name, url };
	return parseCalendarSync(await api(`${base(listingId)}/feeds`, { method: 'POST', body }));
}

export async function refreshCalendarFeed(
	listingId: string,
	feedId: string
): Promise<CalendarSyncOverview> {
	const path = `${feedPath(listingId, feedId)}/refresh`;
	return parseCalendarSync(await api(path, { method: 'POST' }));
}

export async function removeCalendarFeed(
	listingId: string,
	feedId: string
): Promise<CalendarSyncOverview> {
	return parseCalendarSync(await api(feedPath(listingId, feedId), { method: 'DELETE' }));
}

export async function resetCalendarLink(listingId: string): Promise<CalendarSyncOverview> {
	return parseCalendarSync(await api(`${base(listingId)}/link`, { method: 'POST' }));
}

export async function blockDates(
	listingId: string,
	startsOn: string,
	endsOn: string
): Promise<CalendarSyncOverview> {
	const body = { starts_on: startsOn, ends_on: endsOn };
	return parseCalendarSync(await api(`${base(listingId)}/blocks`, { method: 'POST', body }));
}

export async function unblockDates(
	listingId: string,
	blockId: string
): Promise<CalendarSyncOverview> {
	const path = `${base(listingId)}/blocks/${encodeURIComponent(blockId)}`;
	return parseCalendarSync(await api(path, { method: 'DELETE' }));
}
