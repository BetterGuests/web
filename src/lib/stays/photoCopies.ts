import { readArray, readBoolean, readNumber, readString } from '../api/json.ts';
import { MIN_PHOTOS } from './listingMedia.ts';

export interface PhotoCopy {
	readonly listingId: string;
	readonly total: number;
	readonly saved: number;
	readonly done: boolean;
}

export type PlacePhotoState = 'copying' | 'missing' | 'ready';

export function parsePhotoCopies(raw: unknown): PhotoCopy[] {
	return readArray(raw, 'photos').map((entry) => ({
		listingId: readString(entry, 'listing_id'),
		total: readNumber(entry, 'total'),
		saved: readNumber(entry, 'saved'),
		done: readBoolean(entry, 'done')
	}));
}

export function copyFor(copies: readonly PhotoCopy[], listingId: string): PhotoCopy | undefined {
	return copies.find((copy) => copy.listingId === listingId);
}

export function isCopying(copies: readonly PhotoCopy[]): boolean {
	return copies.some((copy) => !copy.done);
}

export function copyTotals(copies: readonly PhotoCopy[]): { saved: number; total: number } {
	return {
		saved: copies.reduce((sum, copy) => sum + (copy.done ? copy.total : copy.saved), 0),
		total: copies.reduce((sum, copy) => sum + copy.total, 0)
	};
}

const photos = (count: number) => (count === 1 ? '1 photo' : `${count} photos`);

export function copyNote(copy: PhotoCopy): string {
	if (!copy.done && copy.saved === copy.total) return 'Photos copied, finishing up';
	if (!copy.done) return `Copying photos, ${copy.saved} of ${copy.total}`;
	if (copy.saved === copy.total) return `${photos(copy.saved)} copied`;
	return `${copy.saved} of ${photos(copy.total)} copied`;
}

export function shortCopyNote(copy: PhotoCopy): string {
	return copy.saved === copy.total ? 'Finishing up' : `Photos ${copy.saved} of ${copy.total}`;
}

export function placePhotoState(count: number, copy: PhotoCopy | undefined): PlacePhotoState {
	if (copy && !copy.done) return 'copying';
	return count >= MIN_PHOTOS ? 'ready' : 'missing';
}

export function placePhotoNote(count: number, copy: PhotoCopy | undefined): string {
	if (copy && !copy.done) return copyNote(copy);
	if (count >= MIN_PHOTOS) return photos(count);
	return count === 0
		? `Needs ${MIN_PHOTOS} photos`
		: `${photos(count)}, needs ${MIN_PHOTOS - count} more`;
}
