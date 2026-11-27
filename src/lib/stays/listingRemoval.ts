export function alreadyGone(failure: { status: number; message: string }): boolean {
	return failure.status === 404 && failure.message === 'listing not found';
}

export function refusalReason({ status, message }: { status: number; message: string }): string {
	if (status === 404 || status === 405) return 'This server cannot delete listings yet.';
	return message ? asSentence(message) : 'That did not go through. Try again.';
}

export async function removeEach(
	ids: readonly string[],
	remove: (id: string) => Promise<unknown>,
	explain: (error: unknown) => { status: number; message: string }
): Promise<{ gone: string[]; kept: string[]; reason: string }> {
	const gone: string[] = [];
	const kept: string[] = [];
	let reason = '';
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
			kept.push(id);
			reason = refusalReason(refused);
		}
	}
	return { gone, kept, reason };
}

function asSentence(message: string): string {
	const capitalized = message.charAt(0).toUpperCase() + message.slice(1);
	return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

export const DELETE_WARNING =
	'This cannot be undone. Photos and ownership documents are deleted too. A listing that is paused or has bookings or guest messages cannot be deleted.';
