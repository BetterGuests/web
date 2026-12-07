import { api } from '#lib/api/api.ts';
import { parseConnections, type ConnectedApp } from '#lib/api/oauthConnectionsParsing.ts';

export async function listConnectedApps(): Promise<ConnectedApp[]> {
	return parseConnections(await api('/api/v1/oauth/connections'));
}

export async function disconnectApp(clientId: string): Promise<void> {
	await api(`/api/v1/oauth/connections/${encodeURIComponent(clientId)}`, { method: 'DELETE' });
}
