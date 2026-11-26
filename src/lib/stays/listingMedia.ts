export const MIN_PHOTOS = 5;
export const MAX_PHOTOS = 20;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_PHOTO_EDGE = 2560;
export const PHOTO_TYPES = [
	'image/jpeg',
	'image/png',
	'image/webp',
	'image/heic',
	'image/heif',
	'image/avif'
] as const;
const PHOTO_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.avif'] as const;
export const PHOTO_ACCEPT = [...PHOTO_TYPES, ...PHOTO_EXTENSIONS].join(',');

const MIN_NIGHTLY_CENTS = 100;
const MAX_NIGHTLY_CENTS = 10_000_000;
const CENTS_PER_DOLLAR = 100;
const REFUSED_PHOTO_STATUS = 422;
const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
export const MEMBER_DISCOUNT_PERCENT = 15;

export function nightlyCents(input: string): number | null {
	const text = input.trim().replace(/^\$/, '').replaceAll(',', '');
	if (!PRICE_PATTERN.test(text)) return null;
	const cents = Math.round(Number(text) * CENTS_PER_DOLLAR);
	return cents >= MIN_NIGHTLY_CENTS && cents <= MAX_NIGHTLY_CENTS ? cents : null;
}

export function priceInput(cents: number): string {
	if (cents <= 0) return '';
	const dollars = cents / CENTS_PER_DOLLAR;
	return Number.isInteger(dollars) ? String(dollars) : dollars.toFixed(2);
}

export function memberPriceCents(otherSiteInput: string): number | null {
	const otherSiteCents = nightlyCents(otherSiteInput);
	if (otherSiteCents === null) return null;
	const discountedDollars = Math.floor(
		(otherSiteCents * (100 - MEMBER_DISCOUNT_PERCENT)) / 100 / CENTS_PER_DOLLAR
	);
	const cents = discountedDollars * CENTS_PER_DOLLAR;
	return cents >= MIN_NIGHTLY_CENTS ? cents : null;
}

function hasPhotoExtension(name: string): boolean {
	const lower = name.toLowerCase();
	return PHOTO_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

export function photoChoiceProblem(type: string, size: number, name = ''): string {
	const knownType = (PHOTO_TYPES as readonly string[]).includes(type);
	const unlabelled = type === '' || type === 'application/octet-stream';
	if (!knownType && !(unlabelled && hasPhotoExtension(name)))
		return 'Use a photo from your phone or camera: JPEG, PNG, WebP, HEIC or AVIF.';
	if (size === 0) return 'That photo is empty.';
	return '';
}

export function fittedSize(width: number, height: number): { width: number; height: number } {
	const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(width, height));
	return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

interface ScreenedPhoto {
	readonly screening?: string;
}

export function refusedPhotos<Photo extends ScreenedPhoto>(photos: readonly Photo[]): Photo[] {
	return photos.filter((photo) => photo.screening === 'refused');
}

export function publishBlocker(setup: {
	nightlyCents: number;
	photos: readonly ScreenedPhoto[];
}): string {
	const refused = refusedPhotos(setup.photos).length;
	const missingPrice = setup.nightlyCents <= 0;
	const missingPhoto = setup.photos.length - refused < MIN_PHOTOS;
	if (refused) {
		return refused === 1
			? 'Remove the photo we cannot use before publishing.'
			: `Remove the ${refused} photos we cannot use before publishing.`;
	}
	if (missingPrice && missingPhoto) {
		return `Add at least ${MIN_PHOTOS} photos and a nightly price before publishing.`;
	}
	if (missingPrice) return 'Set a nightly price before publishing.';
	if (missingPhoto) return `Add at least ${MIN_PHOTOS} photos before publishing.`;
	return '';
}

export function photoRequirement(count: number): string {
	if (count >= MIN_PHOTOS) return `You have ${count} photos.`;
	const missing = MIN_PHOTOS - count;
	const progress = count
		? `You have ${count}, add ${missing} more.`
		: `Add ${missing} to continue.`;
	return `We require at least ${MIN_PHOTOS} photos. ${progress}`;
}

export function isRefusedPhoto(error: unknown): boolean {
	return (
		typeof error === 'object' &&
		error !== null &&
		'status' in error &&
		error.status === REFUSED_PHOTO_STATUS
	);
}

export function refusedPhotoNotice(fileName: string, reason: string): string {
	return `${fileName}: ${reason || 'that photo cannot be used'}.`;
}
