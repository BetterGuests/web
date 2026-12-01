import { MIN_PHOTOS } from './listingMedia.ts';

export type BarFills = readonly [place: number, media: number, publish: number];

const HALF = 0.5;

export function detailsFills(stepIndex: number, stepCount: number, share: number): BarFills {
	return [(stepIndex + share) / stepCount, 0, 0];
}

export function filledShare<Field extends string>(
	form: Readonly<Record<Field, string>>,
	fields: readonly Field[],
	errors: Readonly<Partial<Record<Field, string>>>
): number {
	const filled = fields.filter((field) => form[field].trim() !== '' && !errors[field]);
	return fields.length === 0 ? 0 : filled.length / fields.length;
}

export function mediaFills(photoCount: number, nightlyCents: number): BarFills {
	const pictured = Math.min(photoCount / MIN_PHOTOS, 1);
	const priced = nightlyCents > 0 ? 1 : 0;
	return [1, (pictured + priced) * HALF, 0];
}

export function publishFills(dressed: boolean, published: boolean): BarFills {
	return [1, dressed ? 1 : 0, published ? 1 : 0];
}
