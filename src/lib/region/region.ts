import { pages } from '#lib/content/legal.ts';
import { PLAY_PATH } from '#lib/gate/gate.ts';
import type { Visitor } from '#lib/region/types.ts';

export const COUNTRY_HEADER = 'cf-ipcountry';
export const WAITLIST_PATH = '/waitlist';

const SERVED_COUNTRIES: ReadonlySet<string> = new Set(['US', 'PR', 'GU', 'VI', 'AS', 'MP']);

export function visitorFrom(countryHeader: string | null): Visitor {
	const country = countryHeader?.trim().toUpperCase() ?? '';
	return { country, waitlisted: country !== '' && !SERVED_COUNTRIES.has(country) };
}

export function isOpenAbroad(pathname: string): boolean {
	return (
		pathname === WAITLIST_PATH || pathname === PLAY_PATH || pages[pathname.slice(1)]?.legal === true
	);
}
