import { ApiError, api } from '#lib/api/api.ts';
import { readArray, readNumber, readOptionalString, readString } from '#lib/api/json.ts';
import { MAX_PHOTO_BYTES, fittedSize } from '#lib/stays/listingMedia.ts';

const UPLOAD_TYPE = 'image/jpeg';
const UPLOAD_QUALITY = 0.86;

export type PhotoScreening = 'pending' | 'passed' | 'refused';

export interface SetupPhoto {
	readonly id: string;
	readonly url: string;
	readonly altText: string;
	readonly screening: PhotoScreening;
	readonly refusal: string;
}

function screeningOf(photo: unknown): PhotoScreening {
	const value = readOptionalString(photo, 'screening');
	return value === 'pending' || value === 'refused' ? value : 'passed';
}

export interface ListingSetup {
	readonly status: string;
	readonly nightlyCents: number;
	readonly photos: readonly SetupPhoto[];
}

const listingPath = (id: string) => `/api/v1/listings/${encodeURIComponent(id)}`;

function parseSetup(raw: unknown): ListingSetup {
	return {
		status: readString(raw, 'status'),
		nightlyCents: readNumber(raw, 'nightly_price_cents'),
		photos: readArray(raw, 'photos').map((photo) => ({
			id: readString(photo, 'id'),
			url: readOptionalString(photo, 'url') ?? '',
			altText: readOptionalString(photo, 'alt_text') ?? '',
			screening: screeningOf(photo),
			refusal: readOptionalString(photo, 'refusal') ?? ''
		}))
	};
}

export async function fetchListingSetup(id: string): Promise<ListingSetup> {
	return parseSetup(await api(`${listingPath(id)}/setup`));
}

export async function setNightlyPrice(id: string, cents: number): Promise<ListingSetup> {
	return parseSetup(
		await api(`${listingPath(id)}/price`, { method: 'PUT', body: { nightly_cents: cents } })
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

async function withoutHiddenData(file: File): Promise<Blob> {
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

export async function uploadListingPhoto(id: string, file: File): Promise<ListingSetup> {
	const photo = await withoutHiddenData(file);
	const ticket = await api(`${listingPath(id)}/photos/uploads`, {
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
	return parseSetup(
		await api(`${listingPath(id)}/photos`, {
			method: 'POST',
			body: { photo_key: readString(ticket, 'photo_key') }
		})
	);
}
