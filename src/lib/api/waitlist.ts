import { api } from '#lib/api/api.ts';

export async function joinWaitlist(email: string, country: string): Promise<void> {
	await api('/api/v1/waitlist', { method: 'POST', body: { email, country } });
}
