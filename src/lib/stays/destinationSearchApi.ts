import { api, failureOf } from '#lib/api/api.ts';
import { readArray } from '#lib/api/json.ts';
import {
	readSearchResult,
	readSuggestion,
	searchQuery,
	type DestinationResult,
	type DestinationSuggestion,
	type SearchRequest
} from '#lib/stays/destinationSearch.ts';

const NOT_FOUND = 404;

export async function searchDestination(
	request: SearchRequest,
	signal: AbortSignal
): Promise<DestinationResult | null> {
	try {
		const body = await api(`/api/v1/listings/search?${searchQuery(request)}`, { signal });
		return readSearchResult(body);
	} catch (error) {
		if (failureOf(error).status === NOT_FOUND) return null;
		throw error;
	}
}

export async function suggestDestinations(
	text: string,
	signal: AbortSignal
): Promise<DestinationSuggestion[]> {
	const query = text.trim();
	if (!query) return [];
	try {
		const body = await api(`/api/v1/destinations/suggest?q=${encodeURIComponent(query)}`, {
			signal
		});
		return readArray(body, 'suggestions').map(readSuggestion);
	} catch (error) {
		if (signal.aborted || failureOf(error).status === NOT_FOUND) return [];
		throw error;
	}
}
