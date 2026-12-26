import type { Stay } from '#lib/stays/types.ts';

export type StayArrival =
	| { readonly kind: 'found'; readonly stay: Stay }
	| { readonly kind: 'missing' }
	| { readonly kind: 'failed'; readonly error: unknown };

export async function settleStay(loading: Promise<Stay | null>): Promise<StayArrival> {
	try {
		const stay = await loading;
		return stay ? { kind: 'found', stay } : { kind: 'missing' };
	} catch (error) {
		return { kind: 'failed', error };
	}
}

export function nextArrival(known: Stay | null, arrived: StayArrival): StayArrival {
	if (!known) return arrived;
	const unchanged =
		arrived.kind === 'failed' ||
		(arrived.kind === 'found' && JSON.stringify(arrived.stay) === JSON.stringify(known));
	return unchanged ? { kind: 'found', stay: known } : arrived;
}
