export function refundCentsFrom(dollars: string, paidCents: number): number | null {
	const trimmed = dollars.trim();
	if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
	const cents = Math.round(Number(trimmed) * 100);
	return cents <= paidCents ? cents : null;
}

export function cancelledHeadline(cancelledBy: 'guest' | 'host' | 'expired'): string {
	if (cancelledBy === 'expired') return 'The request ran out of time';
	return cancelledBy === 'host' ? 'The host cancelled' : 'The guest cancelled';
}
