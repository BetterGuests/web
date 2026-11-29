import { api, authToken } from '#lib/api/api.ts';
import { readField } from '#lib/api/json.ts';

const PREFERENCES_PATH = '/api/v1/email/preferences';
const INTERESTS_PATH = '/api/v1/email/interests';

type Interest = { place: string } | { listing_id: string };

export async function fetchPicksChoice(): Promise<boolean> {
	return readField(await api(PREFERENCES_PATH), 'picks') === true;
}

export async function savePicksChoice(picks: boolean): Promise<void> {
	await api(PREFERENCES_PATH, { method: 'PUT', body: { picks } });
}

export async function shareInterest(interest: Interest): Promise<void> {
	if ('place' in interest && !interest.place.trim()) return;
	try {
		if (!(await authToken())) return;
		await api(INTERESTS_PATH, { method: 'POST', body: interest });
	} catch {
		return;
	}
}
