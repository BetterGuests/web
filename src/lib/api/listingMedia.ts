import { ApiError, api } from '#lib/api/api.ts';
import {
	readArray,
	readBoolean,
	readNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';
import { MAX_PHOTO_BYTES, fittedSize } from '#lib/stays/listingMedia.ts';
import type { RuleOption } from '#lib/stays/houseRules.ts';

const UPLOAD_TYPE = 'image/jpeg';
const UPLOAD_QUALITY = 0.86;

export type PhotoScreening = 'pending' | 'passed' | 'refused';

export interface SetupPhoto {
	readonly id: string;
	readonly url: string;
	readonly altText: string;
	readonly screening: PhotoScreening;
	readonly refusal: string;
	readonly inReview: boolean;
}

function screeningOf(photo: unknown): PhotoScreening {
	const value = readOptionalString(photo, 'screening');
	return value === 'pending' || value === 'refused' ? value : 'passed';
}

export interface ListingFacts {
	readonly title: string;
	readonly description: string;
	readonly city: string;
	readonly propertyType: string;
	readonly maxGuests: number;
	readonly bedrooms: number;
	readonly beds: number;
	readonly bathrooms: number;
	readonly checkInTime: string;
	readonly checkOutTime: string;
}

export interface ListingSetup {
	readonly facts: ListingFacts;
	readonly rules: readonly string[];
	readonly rulesSet: boolean;
	readonly ruleOptions: readonly RuleOption[];
	readonly status: string;
	readonly nightlyCents: number;
	readonly minimumNights: number;
	readonly bookingUrl: string;
	readonly bookingUrlFillsDates: boolean;
	readonly photos: readonly SetupPhoto[];
}

const listingPath = (id: string) => `/api/v1/listings/${encodeURIComponent(id)}`;

function parseFacts(raw: unknown): ListingFacts {
	return {
		title: readString(raw, 'title'),
		description: readString(raw, 'description'),
		city: readString(raw, 'city'),
		propertyType: readString(raw, 'property_type'),
		maxGuests: readNumber(raw, 'max_guests'),
		bedrooms: readNumber(raw, 'bedrooms'),
		beds: readNumber(raw, 'beds'),
		bathrooms: readNumber(raw, 'bathrooms'),
		checkInTime: readString(raw, 'check_in_time'),
		checkOutTime: readString(raw, 'check_out_time')
	};
}

const strings = (values: unknown): string[] =>
	Array.isArray(values) ? values.filter((value) => typeof value === 'string') : [];

function parseRuleOption(raw: unknown): RuleOption {
	return {
		key: readString(raw, 'key'),
		label: readString(raw, 'label'),
		template: readString(raw, 'template'),
		choices: readArray(raw, 'choices').map(strings),
		defaults: strings(readArray(raw, 'defaults'))
	};
}

function parseSetup(raw: unknown): ListingSetup {
	return {
		facts: parseFacts(raw),
		rules: readArray(raw, 'rules').map((rule) => readString(rule, 'title')),
		rulesSet: readBoolean(raw, 'rules_set'),
		ruleOptions: readArray(raw, 'rule_options').map(parseRuleOption),
		status: readString(raw, 'status'),
		nightlyCents: readNumber(raw, 'nightly_price_cents'),
		minimumNights: readNumber(raw, 'minimum_nights', 1),
		bookingUrl: readOptionalString(raw, 'booking_url') ?? '',
		bookingUrlFillsDates: readBoolean(raw, 'booking_url_fills_dates'),
		photos: readArray(raw, 'photos').map((photo) => ({
			id: readString(photo, 'id'),
			url: readOptionalString(photo, 'url') ?? '',
			altText: readOptionalString(photo, 'alt_text') ?? '',
			screening: screeningOf(photo),
			refusal: readOptionalString(photo, 'refusal') ?? '',
			inReview: readBoolean(photo, 'in_review')
		}))
	};
}

export async function fetchListingSetup(id: string): Promise<ListingSetup> {
	return parseSetup(await api(`${listingPath(id)}/setup`));
}

export async function setListingWords(
	id: string,
	title: string,
	description: string
): Promise<ListingSetup> {
	return parseSetup(
		await api(`${listingPath(id)}/words`, { method: 'PUT', body: { title, description } })
	);
}

export async function setHouseRules(id: string, rules: readonly string[]): Promise<ListingSetup> {
	return parseSetup(
		await api(`${listingPath(id)}/rules`, {
			method: 'PUT',
			body: { rules: rules.map((title) => ({ title })) }
		})
	);
}

export async function setNightlyPrice(id: string, cents: number): Promise<ListingSetup> {
	return parseSetup(
		await api(`${listingPath(id)}/price`, { method: 'PUT', body: { nightly_cents: cents } })
	);
}

export async function setMinimumNights(id: string, nights: number): Promise<ListingSetup> {
	return parseSetup(
		await api(`${listingPath(id)}/minimum-nights`, {
			method: 'PUT',
			body: { minimum_nights: nights }
		})
	);
}

export async function setBookingLink(id: string, url: string): Promise<ListingSetup> {
	return parseSetup(
		await api(`${listingPath(id)}/booking-link`, { method: 'PUT', body: { booking_url: url } })
	);
}

export async function removeListingPhoto(id: string, photoId: string): Promise<ListingSetup> {
	return parseSetup(
		await api(`${listingPath(id)}/photos/${encodeURIComponent(photoId)}`, { method: 'DELETE' })
	);
}

export async function reorderListingPhotos(
	id: string,
	photoIds: readonly string[]
): Promise<ListingSetup> {
	return parseSetup(
		await api(`${listingPath(id)}/photos/order`, { method: 'PUT', body: { photo_ids: photoIds } })
	);
}

const HEIC_PATTERN = /\.(heic|heif)$/i;

function looksLikeHeic(file: File): boolean {
	return file.type === 'image/heic' || file.type === 'image/heif' || HEIC_PATTERN.test(file.name);
}

async function decodeHeic(file: File): Promise<ImageBitmap> {
	const { heicTo } = await import('heic-to/csp');
	return heicTo({ blob: file, type: 'bitmap', options: { imageOrientation: 'from-image' } });
}

async function decodePhoto(file: File): Promise<ImageBitmap> {
	try {
		return await createImageBitmap(file, { imageOrientation: 'from-image' });
	} catch {
		if (!looksLikeHeic(file)) throw new ApiError(0, 'We could not read that photo. Pick another.');
	}
	try {
		return await decodeHeic(file);
	} catch {
		throw new ApiError(0, 'We could not open that iPhone photo. Pick another.');
	}
}

export async function preparePhoto(file: File): Promise<Blob> {
	const bitmap = await decodePhoto(file);
	const size = fittedSize(bitmap.width, bitmap.height);
	const canvas = document.createElement('canvas');
	canvas.width = size.width;
	canvas.height = size.height;
	canvas.getContext('2d')?.drawImage(bitmap, 0, 0, size.width, size.height);
	bitmap.close();
	const blob = await new Promise<Blob | null>((done) => {
		canvas.toBlob(done, UPLOAD_TYPE, UPLOAD_QUALITY);
	});
	if (!blob) throw new ApiError(0, 'We could not prepare that photo. Pick another.');
	if (blob.size > MAX_PHOTO_BYTES) throw new ApiError(0, 'That photo is too big. Pick another.');
	return blob;
}

async function sendPhoto(ticketPath: string, file: File): Promise<string> {
	const photo = await preparePhoto(file);
	const ticket = await putPhoto(ticketPath, photo);
	return readString(ticket, 'photo_key');
}

export async function putPhoto(ticketPath: string, photo: Blob): Promise<unknown> {
	const ticket = await api(ticketPath, {
		method: 'POST',
		body: { content_type: UPLOAD_TYPE, size_bytes: photo.size }
	});
	let response: Response;
	try {
		response = await fetch(readString(ticket, 'upload_url'), {
			method: 'PUT',
			headers: { 'Content-Type': UPLOAD_TYPE },
			body: photo
		});
	} catch {
		throw new ApiError(0, 'The upload did not finish. Check your connection and try again.');
	}
	if (!response.ok) throw new ApiError(response.status, 'The upload was refused.');
	return ticket;
}

export async function uploadListingPhoto(id: string, file: File): Promise<ListingSetup> {
	const photoKey = await sendPhoto(`${listingPath(id)}/photos/uploads`, file);
	return parseSetup(
		await api(`${listingPath(id)}/photos`, { method: 'POST', body: { photo_key: photoKey } })
	);
}
