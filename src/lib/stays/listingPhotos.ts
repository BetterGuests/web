import { readArray, readNumber, readOptionalString, readString } from '#lib/api/json.ts';

export interface ListingPhoto {
	readonly url: string;
	readonly cardUrl: string;
	readonly alt: string;
}

export function readListingPhotos(listing: unknown): ListingPhoto[] {
	return readArray(listing, 'photos')
		.toSorted((a, b) => readNumber(a, 'position') - readNumber(b, 'position'))
		.map((photo) => {
			const url = readString(photo, 'url');
			return {
				url,
				cardUrl: readOptionalString(photo, 'card_url') ?? url,
				alt: readString(photo, 'alt_text')
			};
		});
}
