import type { FoundPlace } from '#lib/stays/reverseAddress.ts';

interface Destination {
	readonly pattern: RegExp;
	readonly place: FoundPlace;
}

const SMOKY_MOUNTAINS: Destination = {
	pattern:
		/^(?:the )?(?:great )?smok(?:(?:ys|ies|eys)|(?:y|ey|ie) (?:m(?:ou?|uo)[a-z]*|mtns?|mts?))(?: national park)?(?: (?:tn|tennessee|nc|north carolina))?$/,
	place: { lat: 35.675, lon: -83.475, bounds: [-84.05, 35.35, -82.9, 36] }
};

const DESTINATIONS: readonly Destination[] = [SMOKY_MOUNTAINS];

function plainWords(text: string): string {
	return text
		.toLowerCase()
		.replace(/[^a-z]+/g, ' ')
		.trim();
}

export function destinationNamed(query: string): FoundPlace | null {
	const wanted = plainWords(query);
	return DESTINATIONS.find(({ pattern }) => pattern.test(wanted))?.place ?? null;
}
