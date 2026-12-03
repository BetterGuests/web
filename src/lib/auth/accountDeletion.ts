import { readArray, readBoolean, readNumber, readString } from '#lib/api/json.ts';
import { CONTACT_PRIVACY } from '#lib/content/contacts.ts';

export interface DeletionBlocker {
	readonly listingTitle: string;
}

export interface DeletionPreview {
	readonly allowed: boolean;
	readonly blockers: readonly DeletionBlocker[];
	readonly hostedStaysToCancel: number;
	readonly tripsAhead: number;
}

const BLOCKER_ADVICE = 'This booking is still open. Finish or cancel it first.';

export function parseDeletionPreview(raw: unknown): DeletionPreview {
	return {
		allowed: readBoolean(raw, 'allowed'),
		blockers: readArray(raw, 'blockers').map((blocker) => ({
			listingTitle: readString(blocker, 'listing_title')
		})),
		hostedStaysToCancel: readNumber(raw, 'hosted_stays_to_cancel'),
		tripsAhead: readNumber(raw, 'trips_ahead')
	};
}

function counted(count: number, noun: string): string {
	return count === 1 ? `1 ${noun}` : `${String(count)} ${noun}s`;
}

function blockedLines(blockers: readonly DeletionBlocker[]): string[] {
	const lines = blockers.map((blocker) =>
		blocker.listingTitle ? `${blocker.listingTitle}: ${BLOCKER_ADVICE}` : BLOCKER_ADVICE
	);
	return ['You cannot delete your account yet.', ...new Set(lines)];
}

export function deletionMessage(preview: DeletionPreview): string {
	if (!preview.allowed) return blockedLines(preview.blockers).join('\n\n');
	const lines = [
		'This cannot be undone. Your sign in, profile, photos and ID check data are deleted. We keep booking records.'
	];
	if (preview.hostedStaysToCancel > 0) {
		lines.push(
			`${counted(preview.hostedStaysToCancel, 'upcoming booking')} at your places will be cancelled.`
		);
	}
	if (preview.tripsAhead > 0) {
		lines.push(
			`You have ${counted(preview.tripsAhead, 'upcoming trip')}. Deleting does not cancel it. Cancel it first.`
		);
	}
	lines.push(`Questions: ${CONTACT_PRIVACY}`);
	return lines.join('\n\n');
}
