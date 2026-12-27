export function alreadyGone(failure: { status: number; message: string }): boolean {
	return failure.status === 404 && failure.message === 'listing not found';
}

export function refusalReason({ status, message }: { status: number; message: string }): string {
	if (status === 404 || status === 405) return 'This server cannot delete listings yet.';
	return message ? asSentence(message) : 'That did not go through. Try again.';
}

export interface Refusal {
	id: string;
	reason: string;
	final: boolean;
}

const FINAL_STATUSES: readonly number[] = [403, 409];

export async function removeEach(
	ids: readonly string[],
	remove: (id: string) => Promise<unknown>,
	explain: (error: unknown) => { status: number; message: string }
): Promise<{ gone: string[]; kept: Refusal[] }> {
	const gone: string[] = [];
	const kept: Refusal[] = [];
	for (const id of ids) {
		try {
			await remove(id);
			gone.push(id);
		} catch (error) {
			const refused = explain(error);
			if (alreadyGone(refused)) {
				gone.push(id);
				continue;
			}
			kept.push({
				id,
				reason: refusalReason(refused),
				final: FINAL_STATUSES.includes(refused.status)
			});
		}
	}
	return { gone, kept };
}

export const BACKGROUND_AFTER_MS = 30_000;

export async function outlasts(work: Promise<unknown>, ms: number): Promise<boolean> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const slow = new Promise<true>((resolve) => {
		timer = setTimeout(() => {
			resolve(true);
		}, ms);
	});
	try {
		return await Promise.race([work.then(() => false), slow]);
	} finally {
		clearTimeout(timer);
	}
}

export function removalTitle(count: number): string {
	return count === 1 ? 'Delete listing?' : `Delete ${count} listings?`;
}

export function removalWarning(count: number): string {
	if (count === 1) {
		return 'This cannot be undone. A listing with bookings or guest messages is removed from your listings and its records are kept. Otherwise its photos and ownership documents are deleted too. A listing that is paused or has upcoming stays cannot be deleted.';
	}
	return `This cannot be undone. Listings with bookings or guest messages are removed from your listings and their records are kept. Otherwise photos and ownership documents for these ${count} listings are deleted too. Listings that are paused or have upcoming stays cannot be deleted.`;
}

export function deletedNotice(count: number): string {
	return count === 1 ? 'Listing deleted' : `${count} listings deleted`;
}

export function backgroundNotice(count: number): { title: string; body: string } {
	return count === 1
		? {
				title: 'Still deleting your listing',
				body: 'Keep this tab open. We will let you know when it is deleted.'
			}
		: {
				title: `Still deleting ${count} listings`,
				body: 'Keep this tab open. We will let you know when they are deleted.'
			};
}

export function lateRefusalReport(
	deleted: number,
	kept: readonly { title: string; reason: string }[]
): string {
	const [only] = kept;
	if (deleted === 0 && kept.length === 1 && only)
		return `${only.title || 'Untitled listing'} was not deleted. ${only.reason}`;
	return refusalReport(deleted, kept);
}

export function refusalReport(
	deleted: number,
	kept: readonly { title: string; reason: string }[]
): string {
	const [only] = kept;
	if (deleted === 0 && kept.length === 1 && only)
		return `The listing was not deleted. ${only.reason}`;
	const summary =
		kept.length === 1
			? 'One listing was not deleted.'
			: `${kept.length} listings were not deleted.`;
	const lead = deleted ? `${deletedNotice(deleted)}. ${summary}` : summary;
	const lines = kept.map(({ title, reason }) => `${title || 'Untitled listing'}: ${reason}`);
	return [lead, ...lines].join('\n');
}

function asSentence(message: string): string {
	const capitalized = message.charAt(0).toUpperCase() + message.slice(1);
	return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}
