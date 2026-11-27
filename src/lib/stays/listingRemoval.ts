export function alreadyGone(failure: { status: number; message: string }): boolean {
	return failure.status === 404 && failure.message === 'listing not found';
}

export function refusalReason({ status, message }: { status: number; message: string }): string {
	if (status === 404 || status === 405) return 'This server cannot delete listings yet.';
	return message ? asSentence(message) : 'That did not go through. Try again.';
}

function asSentence(message: string): string {
	const capitalized = message.charAt(0).toUpperCase() + message.slice(1);
	return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

export const DELETE_WARNING =
	'This cannot be undone. Photos and ownership documents are deleted too. A listing that is paused or has bookings or guest messages cannot be deleted.';
