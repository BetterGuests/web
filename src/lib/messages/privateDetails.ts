import { isRecord, readArray } from '../api/json.ts';

export function withoutPrivateDetails(page: unknown): unknown {
	if (!isRecord(page)) return page;
	return {
		...page,
		messages: readArray(page, 'messages').map((message) => {
			if (!isRecord(message)) return message;
			return Object.fromEntries(Object.entries(message).filter(([key]) => key !== 'details'));
		})
	};
}

export function shownText(message: { readonly body: string; readonly details?: string }): string {
	return message.details ?? message.body;
}
