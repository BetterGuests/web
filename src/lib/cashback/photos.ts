import { sendPhoto } from '#lib/api/listingMedia.ts';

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
	if (file.size === 0) return 'That photo is empty. Pick another.';
	return '';
}

export function canPreviewPhoto(file: File): boolean {
	return photoContentType(file) !== 'image/heic';
}

export function uploadPhoto(bookingId: string, taskKey: string, file: File): Promise<string> {
	return sendPhoto(
		`/api/v1/bookings/${encodeURIComponent(bookingId)}/cashback/tasks/${encodeURIComponent(taskKey)}/photo-upload`,
		file
	);
}
