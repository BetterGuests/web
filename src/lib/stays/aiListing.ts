import { LISTING_TYPES, PROPERTY_TYPES, type ListingForm } from '#lib/stays/listingForm.ts';

export type Assistant = 'claude' | 'chatgpt' | 'gemini' | 'grok' | 'muse';

export interface AssistantApp {
	readonly id: Assistant;
	readonly name: string;
}

export const ASSISTANTS: readonly AssistantApp[] = [
	{ id: 'claude', name: 'Claude' },
	{ id: 'chatgpt', name: 'ChatGPT' },
	{ id: 'gemini', name: 'Gemini' },
	{ id: 'grok', name: 'Grok' },
	{ id: 'muse', name: 'Muse' }
];

const BLOCK_START = 'BETTERGUESTS LISTING';
const BLOCK_END = 'END LISTING';

const valuesOf = (options: readonly { value: string }[]) =>
	options.map((option) => option.value).join(', ');

export const LISTING_PROMPT = [
	'Help me write my vacation rental listing for BetterGuests.',
	'Ask me short questions, one or two at a time, about the place: what kind of property, what guests get, how many guests it sleeps, bedrooms, beds, bathrooms, and what makes it special. If I paste my Airbnb or Vrbo listing text, use that instead of asking.',
	'Then write a title (4 to 120 characters, plain and specific, no emoji) and a description (3 short paragraphs a guest would enjoy reading, under 2000 characters, honest, no made-up features).',
	'When we are done, reply with exactly this block so I can paste it back. Keep the labels as they are:',
	'',
	BLOCK_START,
	`property_type: one of ${valuesOf(PROPERTY_TYPES)}`,
	`space: one of ${valuesOf(LISTING_TYPES)}`,
	'guests: number',
	'bedrooms: number',
	'beds: number',
	'bathrooms: number, halves allowed',
	'title: the title',
	'description:',
	'the description',
	BLOCK_END
].join('\n');

export function assistantUrl(assistant: Assistant, prompt: string = LISTING_PROMPT): string {
	const query = new URLSearchParams({ q: prompt });
	switch (assistant) {
		case 'claude':
			return `https://claude.ai/new?${query}`;
		case 'chatgpt':
			return `https://chatgpt.com/?${query}`;
		case 'grok':
			return `https://grok.com/?${query}`;
		case 'gemini':
			return 'https://gemini.google.com/app';
		case 'muse':
			return 'https://www.meta.ai/';
	}
}

export type AiListingFields = Partial<
	Pick<
		ListingForm,
		| 'propertyType'
		| 'type'
		| 'maxGuests'
		| 'bedrooms'
		| 'beds'
		| 'bathrooms'
		| 'title'
		| 'description'
	>
>;

const NUMBER_FIELDS = {
	guests: 'maxGuests',
	bedrooms: 'bedrooms',
	beds: 'beds',
	bathrooms: 'bathrooms'
} as const;

function cleanLine(line: string): string {
	return line
		.replace(/^\s*[-*>]\s*/, '')
		.replace(/\*\*/g, '')
		.trim();
}

function matchOption(options: readonly { value: string; label: string }[], raw: string) {
	const wanted = raw.toLowerCase().replace(/[\s-]+/g, '_');
	return options.find(
		(option) =>
			option.value === wanted || option.label.toLowerCase().replace(/\s+/g, '_') === wanted
	)?.value;
}

export function parseAiListing(text: string): AiListingFields | null {
	const start = text.toUpperCase().indexOf(BLOCK_START);
	if (start < 0) return null;
	const afterStart = text.slice(start + BLOCK_START.length);
	const end = afterStart.toUpperCase().indexOf(BLOCK_END);
	const body = (end < 0 ? afterStart : afterStart.slice(0, end)).replace(/```/g, '');
	const fields: AiListingFields = {};
	const lines = body.split(/\r?\n/);
	for (let index = 0; index < lines.length; index++) {
		const line = cleanLine(lines[index] ?? '');
		const match = /^([a-z_ ]+):\s*(.*)$/i.exec(line);
		if (!match) continue;
		const label = (match[1] ?? '').trim().toLowerCase().replace(/\s+/g, '_');
		const value = (match[2] ?? '').trim();
		if (label === 'description') {
			const rest = [value, ...lines.slice(index + 1)].join('\n').trim();
			if (rest) fields.description = rest;
			break;
		}
		if (label === 'title' && value) fields.title = value.replace(/^["']|["']$/g, '');
		if (label === 'property_type') {
			const found = matchOption(PROPERTY_TYPES, value);
			if (found) fields.propertyType = found;
		}
		if (label === 'space') {
			const found = matchOption(LISTING_TYPES, value);
			if (found) fields.type = found;
		}
		if (label in NUMBER_FIELDS) {
			const amount = /\d+(?:\.\d+)?/.exec(value)?.[0];
			if (amount) fields[NUMBER_FIELDS[label as keyof typeof NUMBER_FIELDS]] = amount;
		}
	}
	return Object.keys(fields).length > 0 ? fields : null;
}
