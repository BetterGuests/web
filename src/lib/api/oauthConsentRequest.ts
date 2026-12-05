/** The fields an AI app sends when it asks a guest to connect their account. */
export interface ConsentRequest {
	client_id: string;
	redirect_uri: string;
	code_challenge: string;
	code_challenge_method: string;
	response_type: string;
	state: string;
}

const FIELDS = [
	'client_id',
	'redirect_uri',
	'code_challenge',
	'code_challenge_method',
	'response_type',
	'state'
] as const;

export function consentRequestFrom(params: { get(name: string): string | null }): ConsentRequest {
	const out = {} as ConsentRequest;
	for (const field of FIELDS) out[field] = params.get(field) ?? '';
	return out;
}

export function consentQuery(request: ConsentRequest): string {
	const params = new URLSearchParams();
	for (const field of FIELDS) params.set(field, request[field]);
	return params.toString();
}
