import { readArray, readBoolean, readNumber, readString } from '#lib/api/json.ts';
import { CONTACT_PRIVACY } from '#lib/content/contacts.ts';

export type BlockerReason = 'payment_open' | 'refund_failed' | 'payout_owed';

export interface DeletionBlocker {
	readonly reason: BlockerReason;
	readonly listingTitle: string;
}

export interface DeletionPreview {
	readonly allowed: boolean;
	readonly blockers: readonly DeletionBlocker[];
	readonly hostedStaysToCancel: number;
	readonly tripsAhead: number;
}

const BLOCKER_ADVICE: Readonly<Record<BlockerReason, string>> = {
	payment_open: 'A payment is not finished. Wait for it to finish, or cancel the request.',
	refund_failed: 'A refund to you did not go through. Contact support so we can pay you.',
	payout_owed: 'We still owe you a payout. Finish payout setup so we can send it.'
};

function parseReason(value: string): BlockerReason {
	return value === 'refund_failed' || value === 'payout_owed' ? value : 'payment_open';
}

export function parseDeletionPreview(raw: unknown): DeletionPreview {
	return {
		allowed: readBoolean(raw, 'allowed'),
		blockers: readArray(raw, 'blockers').map((blocker) => ({
			reason: parseReason(readString(blocker, 'reason')),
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
		blocker.listingTitle
			? `${blocker.listingTitle}: ${BLOCKER_ADVICE[blocker.reason]}`
			: BLOCKER_ADVICE[blocker.reason]
	);
	return ['You cannot delete your account yet.', ...new Set(lines)];
}

export function deletionMessage(preview: DeletionPreview): string {
	if (!preview.allowed) return blockedLines(preview.blockers).join('\n\n');
	const lines = [
		'This cannot be undone. Your sign in, profile, photos and ID check data are deleted. We keep booking and payment records.'
	];
	if (preview.hostedStaysToCancel > 0) {
		lines.push(
			`${counted(preview.hostedStaysToCancel, 'upcoming booking')} at your places will be cancelled and refunded in full.`
		);
	}
	if (preview.tripsAhead > 0) {
		lines.push(
			`You have ${counted(preview.tripsAhead, 'upcoming trip')}. Deleting does not cancel or refund it. To get a refund, cancel first.`
		);
	}
	lines.push(`Questions: ${CONTACT_PRIVACY}`);
	return lines.join('\n\n');
}
