export function alreadyGone(failure: { status: number; message: string }): boolean {
	return failure.status === 404 && failure.message === 'listing not found';
}

export function refusalReason({ status, message }: { status: number; message: string }): string {
	if (status === 404 || status === 405) return 'This server cannot delete listings yet.';
	return message || 'That did not go through. Try again.';
}
