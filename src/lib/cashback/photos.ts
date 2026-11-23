import { api } from '#lib/api/api.ts';
import { readOptionalString, readString } from '#lib/api/json.ts';

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const EXTENSION_TYPES: Readonly<Record<string, string>> = {
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	webp: 'image/webp',
	heic: 'image/heic',
	heif: 'image/heic'
};
const ALLOWED_TYPES: ReadonlySet<string> = new Set(Object.values(EXTENSION_TYPES));

export function photoContentType(file: File): string {
	const type = file.type === 'image/heif' ? 'image/heic' : file.type;
	if (ALLOWED_TYPES.has(type)) return type;
	const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
	return EXTENSION_TYPES[extension] ?? '';
}

export function photoProblem(file: File): string {
	if (!photoContentType(file)) return 'Use a JPEG, PNG, WebP or HEIC photo.';
	if (file.size > MAX_PHOTO_BYTES) return 'That photo is too big. Pick one under 10 MB.';
	if (file.size === 0) return 'That photo is empty. Pick another.';
	return '';
}

export function canPreviewPhoto(file: File): boolean {
	return photoContentType(file) !== 'image/heic';
}

export class UploadError extends Error {
	status = 0;

	constructor() {
		super('The photo did not upload. Try again.');
		this.name = 'UploadError';
	}
}

export async function uploadPhoto(bookingId: string, taskKey: string, file: File): Promise<string> {
	const contentType = photoContentType(file);
	const slot = await api(
		`/api/v1/bookings/${encodeURIComponent(bookingId)}/cashback/tasks/${encodeURIComponent(taskKey)}/photo-upload`,
		{ method: 'POST', body: { content_type: contentType, size_bytes: file.size } }
	);
	let response: Response;
	try {
		response = await fetch(readString(slot, 'upload_url'), {
			method: 'PUT',
			headers: { 'Content-Type': readOptionalString(slot, 'content_type') ?? contentType },
			body: file
		});
	} catch {
		throw new UploadError();
	}
	if (!response.ok) throw new UploadError();
	return readString(slot, 'photo_key');
}
