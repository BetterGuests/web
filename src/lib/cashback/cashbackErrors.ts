import { readField } from '#lib/api/json.ts';

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;
const HTTP_SERVER_ERROR = 500;
const HTTP_UNAVAILABLE = 503;

export function describeError(error: unknown): string {
	const rawStatus = readField(error, 'status');
	const rawMessage = readField(error, 'message');
	const status = typeof rawStatus === 'number' ? rawStatus : undefined;
	const message = typeof rawMessage === 'string' ? rawMessage : undefined;
	if (status === HTTP_UNAVAILABLE) return 'Photo upload is not ready yet. Try again later.';
	if (status === HTTP_UNAUTHORIZED) return 'Please sign in to see this.';
	if (status === HTTP_NOT_FOUND) return 'We could not find this booking.';
	if (status === HTTP_FORBIDDEN) return 'You do not have access to this.';
	if (!message || (status ?? 0) >= HTTP_SERVER_ERROR) return 'Something went wrong. Try again.';
	return message;
}
