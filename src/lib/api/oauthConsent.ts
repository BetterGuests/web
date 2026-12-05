import { api } from '#lib/api/api.ts';
import { readString } from '#lib/api/json.ts';
import { consentQuery, type ConsentRequest } from '#lib/api/oauthConsentRequest.ts';

export interface ConsentClient {
	name: string;
	redirectHost: string;
}

export async function describeConsent(request: ConsentRequest): Promise<ConsentClient> {
	const json = await api(`/api/v1/oauth/authorization?${consentQuery(request)}`);
	return {
		name: readString(json, 'client_name'),
		redirectHost: readString(json, 'redirect_host')
	};
}

/** Answers the request; returns where to send the guest next (back to the AI app). */
export async function answerConsent(request: ConsentRequest, approve: boolean): Promise<string> {
	const json = await api('/api/v1/oauth/consent', {
		method: 'POST',
		body: { ...request, approve }
	});
	return readString(json, 'redirect_url');
}
