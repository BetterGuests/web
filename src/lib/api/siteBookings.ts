import { api } from '#lib/api/api.ts';
import {
	toSiteBookings,
	toTeamBookings,
	type SiteBookings,
	type TeamBookings
} from '#lib/stays/siteBookings.ts';

const HOST_PATH = '/api/v1/hosting/site-bookings';
const TEAM_PATH = '/api/v1/admin/site-booking-disputes';

export async function getSiteBookings(): Promise<SiteBookings> {
	return toSiteBookings(await api(HOST_PATH));
}

export async function answerSiteBooking(id: string, ours: boolean): Promise<void> {
	await api(`${HOST_PATH}/${encodeURIComponent(id)}/answer`, { method: 'POST', body: { ours } });
}

export async function disputeSiteBooking(id: string, reason: string): Promise<void> {
	await api(`${HOST_PATH}/${encodeURIComponent(id)}/dispute`, { method: 'POST', body: { reason } });
}

export async function getTeamBookings(): Promise<TeamBookings> {
	return toTeamBookings(await api(TEAM_PATH));
}

export async function settleFeeDispute(id: string, refund: boolean): Promise<void> {
	await api(`${TEAM_PATH}/${encodeURIComponent(id)}/decision`, {
		method: 'POST',
		body: { refund }
	});
}

export async function setCleaningFee(id: string, cleaningCents: number): Promise<void> {
	await api(`/api/v1/admin/site-bookings/${encodeURIComponent(id)}/cleaning`, {
		method: 'POST',
		body: { cleaning_cents: cleaningCents }
	});
}
