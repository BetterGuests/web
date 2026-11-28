import { readArray, readBoolean, readField, readNumber, readString } from '../api/json.ts';
import { emptyListingForm, type ListingForm } from './listingForm.ts';

export const PMS_BATCH_SIZE = 25;

export type PmsState = 'ready' | 'already_added' | 'needs_details' | 'imported' | 'failed';

export interface PmsDraft {
	title: string;
	description: string;
	address: {
		line1: string;
		line2: string;
		city: string;
		region: string;
		postalCode: string;
		countryCode: string;
		latitude: number;
		longitude: number;
	};
	type: string;
	propertyType: string;
	maxGuests: number;
	bedrooms: number;
	beds: number;
	bathrooms: number;
}

export interface PmsCandidate {
	id: string;
	state: PmsState;
	askable: boolean;
	missing: string[];
	photoCount: number;
	coverUrl: string;
	nightlyCents: number;
	draft: PmsDraft;
}

export interface PmsOutcome {
	id: string;
	title: string;
	city: string;
	state: PmsState;
	listingId: string;
	photosQueued: number;
	priceSet: boolean;
	message: string;
}

const STATES: readonly PmsState[] = [
	'ready',
	'already_added',
	'needs_details',
	'imported',
	'failed'
];

function readState(value: unknown): PmsState {
	const found = readString(value, 'state');
	return STATES.find((state) => state === found) ?? 'failed';
}

function parseDraft(raw: unknown): PmsDraft {
	const address = readField(raw, 'address');
	return {
		title: readString(raw, 'title'),
		description: readString(raw, 'description'),
		address: {
			line1: readString(address, 'line1'),
			line2: readString(address, 'line2'),
			city: readString(address, 'city'),
			region: readString(address, 'region'),
			postalCode: readString(address, 'postal_code'),
			countryCode: readString(address, 'country_code'),
			latitude: readNumber(address, 'latitude'),
			longitude: readNumber(address, 'longitude')
		},
		type: readString(raw, 'type'),
		propertyType: readString(raw, 'property_type'),
		maxGuests: readNumber(raw, 'max_guests'),
		bedrooms: readNumber(raw, 'bedrooms'),
		beds: readNumber(raw, 'beds'),
		bathrooms: readNumber(raw, 'bathrooms')
	};
}

export function parseCandidates(raw: unknown): PmsCandidate[] {
	return readArray(raw, 'properties').map((entry) => ({
		id: readString(entry, 'id'),
		state: readState(entry),
		askable: readBoolean(entry, 'askable'),
		missing: readArray(entry, 'missing').filter((item) => typeof item === 'string'),
		photoCount: readNumber(entry, 'photo_count'),
		coverUrl: readString(entry, 'cover_url'),
		nightlyCents: readNumber(entry, 'nightly_cents'),
		draft: parseDraft(readField(entry, 'draft'))
	}));
}

export function parseOutcomes(raw: unknown): PmsOutcome[] {
	return readArray(raw, 'results').map((entry) => ({
		id: readString(entry, 'id'),
		title: readString(entry, 'title'),
		city: readString(entry, 'city'),
		state: readState(entry),
		listingId: readString(entry, 'listing_id'),
		photosQueued: readNumber(entry, 'photos_queued'),
		priceSet: readBoolean(entry, 'price_set'),
		message: readString(entry, 'message')
	}));
}

export type PmsAnswerField = 'propertyType' | 'beds' | 'bathrooms';

export type PmsAnswers = Partial<Record<PmsAnswerField, string>>;

const ASKED_BY_MISSING: Record<string, PmsAnswerField> = {
	'the property type': 'propertyType',
	'the bed count': 'beds',
	'the bathroom count': 'bathrooms'
};

export function askedFields(candidate: PmsCandidate): PmsAnswerField[] {
	if (!candidate.askable) return [];
	return candidate.missing.flatMap((name) => ASKED_BY_MISSING[name] ?? []);
}

export function isAnswered(candidate: PmsCandidate, answers: PmsAnswers = {}): boolean {
	const asked = askedFields(candidate);
	return asked.length > 0 && asked.every((field) => Boolean(answers[field]));
}

export interface PmsAnswerBody {
	property_type: string;
	beds: number;
	bathrooms: number;
}

export function answerBodies(
	ids: readonly string[],
	answers: Readonly<Record<string, PmsAnswers>>
): Record<string, PmsAnswerBody> {
	return Object.fromEntries(
		ids.flatMap((id) => {
			const given = answers[id];
			if (!given) return [];
			const body = {
				property_type: given.propertyType ?? '',
				beds: Number(given.beds ?? 0),
				bathrooms: Number(given.bathrooms ?? 0)
			};
			return [[id, body]];
		})
	);
}

export function readyIds(candidates: readonly PmsCandidate[]): string[] {
	return candidates.filter((candidate) => candidate.state === 'ready').map(({ id }) => id);
}

export function needsNoChoice(candidates: readonly PmsCandidate[]): boolean {
	return candidates.length === 1 && candidates[0]?.state === 'ready';
}

export function selectableIds(
	candidates: readonly PmsCandidate[],
	answers: Readonly<Record<string, PmsAnswers>>
): string[] {
	return candidates
		.filter((entry) => entry.state === 'ready' || isAnswered(entry, answers[entry.id]))
		.map(({ id }) => id);
}

export function inBatches<Item>(items: readonly Item[], size = PMS_BATCH_SIZE): Item[][] {
	const batches: Item[][] = [];
	for (let start = 0; start < items.length; start += size) {
		batches.push(items.slice(start, start + size));
	}
	return batches;
}

export function asSentence(reason: string): string {
	const text = reason.charAt(0).toUpperCase() + reason.slice(1);
	return /[.!?]$/.test(text) ? text : `${text}.`;
}

export function importLabel(count: number): string {
	if (count === 0) return 'Choose a place';
	return count === 1 ? 'Import 1 place' : `Import ${count} places`;
}

export function candidateNote(candidate: PmsCandidate): string {
	if (candidate.state === 'already_added') return 'Already on Better Guests';
	if (candidate.state === 'needs_details') return `Missing ${candidate.missing.join(', ')}`;
	const photos = candidate.photoCount === 1 ? '1 photo' : `${candidate.photoCount} photos`;
	return [candidate.draft.address.city, photos].filter(Boolean).join(' · ');
}

const filled = (value: number, fallback: string) => (value > 0 ? String(value) : fallback);

export function formFromDraft(draft: PmsDraft): ListingForm {
	const blank = emptyListingForm();
	const { address } = draft;
	const pinned = address.latitude !== 0 || address.longitude !== 0;
	return {
		...blank,
		type: draft.type || blank.type,
		propertyType: draft.propertyType || blank.propertyType,
		line1: address.line1,
		line2: address.line2,
		city: address.city,
		region: address.region,
		postalCode: address.postalCode,
		countryCode: address.countryCode || blank.countryCode,
		latitude: pinned ? String(address.latitude) : '',
		longitude: pinned ? String(address.longitude) : '',
		maxGuests: filled(draft.maxGuests, blank.maxGuests),
		bedrooms: String(draft.bedrooms),
		beds: filled(draft.beds, blank.beds),
		bathrooms: filled(draft.bathrooms, blank.bathrooms),
		title: draft.title,
		description: draft.description
	};
}
