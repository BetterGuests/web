import { readField } from '#lib/api/json.ts';

export const BIO_MAX = 240;
export const DETAIL_MAX = 80;

export interface ProfileDetails {
	bio: string;
	work: string;
	lives: string;
}

function text(source: unknown, key: string, max: number): string {
	const value = readField(source, key);
	return typeof value === 'string' ? value.slice(0, max) : '';
}

export function readProfileDetails(unsafeMetadata: unknown): ProfileDetails {
	const profile = readField(unsafeMetadata, 'profile');
	return {
		bio: text(profile, 'bio', BIO_MAX),
		work: text(profile, 'work', DETAIL_MAX),
		lives: text(profile, 'lives', DETAIL_MAX)
	};
}

export function cleanProfileDetails(details: ProfileDetails): ProfileDetails {
	return {
		bio: details.bio.trim().slice(0, BIO_MAX),
		work: details.work.trim().slice(0, DETAIL_MAX),
		lives: details.lives.trim().slice(0, DETAIL_MAX)
	};
}
