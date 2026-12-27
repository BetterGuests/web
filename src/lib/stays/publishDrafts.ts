import type { HostListing } from './hostListings.ts';
import { copyFor, type PhotoCopy } from './photoCopies.ts';

export interface PublishResult {
	readonly published: readonly string[];
	readonly failures: readonly PublishFailure[];
}

export interface PublishFailure {
	readonly listing: HostListing;
	readonly error: unknown;
}

export interface Publisher {
	publish: (drafts: readonly HostListing[]) => Promise<void>;
}

export function draftsToPublish(
	listings: readonly HostListing[],
	copies: readonly PhotoCopy[]
): HostListing[] {
	return listings.filter(
		(listing) => !listing.published && copyFor(copies, listing.id)?.done !== false
	);
}

export async function publishDrafts(
	drafts: readonly HostListing[],
	publish: (id: string) => Promise<void>,
	onstart?: (listing: HostListing, done: number) => void
): Promise<PublishResult> {
	const published: string[] = [];
	const failures: PublishFailure[] = [];
	for (const [done, listing] of drafts.entries()) {
		onstart?.(listing, done);
		try {
			await publish(listing.id);
			published.push(listing.id);
		} catch (error) {
			failures.push({ listing, error });
		}
	}
	return { published, failures };
}

const places = (count: number) => (count === 1 ? '1 place' : `${count} places`);

export function publishSummary(published: number, reasons: readonly string[]): string {
	if (reasons.length === 0) return `${places(published)} published.`;
	const known = [...new Set(reasons.filter(Boolean))];
	const why = known.length === 1 ? `: ${known[0]}` : '';
	const held = `${places(reasons.length)} not published${why}.`;
	return published > 0 ? `${places(published)} published. ${held}` : held;
}
