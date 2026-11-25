export type JsonRecord = Record<string, unknown>;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiOptions {
	method?: HttpMethod;
	body?: unknown;
	fetch?: typeof fetch;
	signal?: AbortSignal;
}

export interface ApiFailure {
	status: number;
	message: string;
}

export interface FetchOptions {
	fetch?: typeof fetch;
}
