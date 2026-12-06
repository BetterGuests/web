import { isRecord, readArray, readOptionalString, readString } from '#lib/api/json.ts';

/** An AI app (ChatGPT, Claude) the guest has connected to their account. */
export interface ConnectedApp {
	clientId: string;
	name: string;
	lastUsedAt: string | null;
	expiresAt: string;
}

export function parseConnections(json: unknown): ConnectedApp[] {
	const apps: ConnectedApp[] = [];
	for (const item of readArray(json, 'connections')) {
		if (!isRecord(item)) continue;
		const clientId = readString(item, 'client_id');
		if (!clientId) continue;
		apps.push({
			clientId,
			name: readString(item, 'name', 'An app'),
			lastUsedAt: readOptionalString(item, 'last_used_at') ?? null,
			expiresAt: readString(item, 'expires_at')
		});
	}
	return apps;
}

/** "Last used Dec 5", or "Not used yet". */
export function lastUsedLabel(app: ConnectedApp, locale = 'en-US'): string {
	if (!app.lastUsedAt) return 'Not used yet';
	const date = new Date(app.lastUsedAt);
	if (Number.isNaN(date.getTime())) return 'Not used yet';
	return `Last used ${date.toLocaleDateString(locale, { month: 'short', day: 'numeric' })}`;
}
