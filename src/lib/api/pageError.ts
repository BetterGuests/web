import { error } from '@sveltejs/kit';
import { failureOf } from '#lib/api/api.ts';

const NETWORK_FAILURE = 0;
const SERVICE_UNAVAILABLE = 503;
const HTTP_ERROR_MIN = 400;
const HTTP_ERROR_MAX = 599;
const UNEXPECTED_FAILURE = 500;

export function throwPageError(failure: unknown): never {
	const { status, message } = failureOf(failure);
	if (status === NETWORK_FAILURE) {
		error(SERVICE_UNAVAILABLE, { message: 'We could not reach the server.', offline: true });
	}
	const known = status >= HTTP_ERROR_MIN && status <= HTTP_ERROR_MAX;
	error(known ? status : UNEXPECTED_FAILURE, message || 'Request failed');
}
