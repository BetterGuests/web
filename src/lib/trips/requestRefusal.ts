import type { ApiFailure } from '../api/types.ts';
import { asSentence } from '../stays/pmsImport.ts';

const HTTP_SERVER_ERROR = 500;

function reasonFor({ status, message }: ApiFailure): string {
	if (status === 0) return 'You seem to be offline. Try again.';
	if (status >= HTTP_SERVER_ERROR) return 'Something broke on our side. Try again.';
	return message ? asSentence(message) : 'That did not go through. Try again.';
}

export function requestRefusal(guestName: string, failure: ApiFailure): string {
	return `We could not update ${guestName}’s request. ${reasonFor(failure)}`;
}
