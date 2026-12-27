import { nightlyCents, priceInput } from './listingMedia.ts';
import { MINIMUM_NIGHTS_PROBLEM, minimumNights } from './minimumStay.ts';

const TITLE_LENGTH = { least: 4, most: 120 } as const;
const DESCRIPTION_LENGTH = { least: 20, most: 5000 } as const;

interface SavedListing {
	readonly facts: { readonly title: string; readonly description: string };
	readonly nightlyCents: number;
	readonly minimumNights: number;
}

export interface ListingEdit {
	title: string;
	description: string;
	price: string;
	nights: string;
}

export type ListingEditProblems = Partial<Record<keyof ListingEdit, string>>;

export interface ListingChanges {
	readonly words?: { readonly title: string; readonly description: string };
	readonly nightlyCents?: number;
	readonly minimumNights?: number;
}

type CheckedEdit =
	| { readonly ok: true; readonly changes: ListingChanges }
	| { readonly ok: false; readonly problems: ListingEditProblems };

export function editOf(saved: SavedListing): ListingEdit {
	return {
		title: saved.facts.title,
		description: saved.facts.description,
		price: priceInput(saved.nightlyCents),
		nights: String(saved.minimumNights)
	};
}

function fits(text: string, length: { readonly least: number; readonly most: number }): boolean {
	const size = new TextEncoder().encode(text).length;
	return size >= length.least && size <= length.most;
}

export function checkEdit(edit: ListingEdit, saved: SavedListing): CheckedEdit {
	const title = edit.title.trim();
	const description = edit.description.trim();
	const cents = nightlyCents(edit.price);
	const nights = minimumNights(edit.nights);
	const unpriced = saved.nightlyCents <= 0 && edit.price.trim() === '';
	const reworded = title !== saved.facts.title || description !== saved.facts.description;

	const problems: ListingEditProblems = {};
	if (reworded && !fits(title, TITLE_LENGTH)) {
		problems.title = `Use ${TITLE_LENGTH.least} to ${TITLE_LENGTH.most} characters.`;
	}
	if (reworded && !fits(description, DESCRIPTION_LENGTH)) {
		problems.description = `Use ${DESCRIPTION_LENGTH.least} to ${DESCRIPTION_LENGTH.most} characters.`;
	}
	if (cents === null && !unpriced) problems.price = 'Enter a price from $1 to $100,000.';
	if (nights === null) problems.nights = MINIMUM_NIGHTS_PROBLEM;
	if (Object.keys(problems).length) return { ok: false, problems };

	return {
		ok: true,
		changes: {
			...(reworded && { words: { title, description } }),
			...(cents !== null && cents !== saved.nightlyCents && { nightlyCents: cents }),
			...(nights !== null && nights !== saved.minimumNights && { minimumNights: nights })
		}
	};
}
