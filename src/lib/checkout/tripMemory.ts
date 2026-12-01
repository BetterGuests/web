import type { Trip } from './tripChange.ts';

export interface Party {
	adults: number;
	children: number;
	infants: number;
	pets: number;
}

export interface KeptTrip {
	readonly start: string;
	readonly end: string;
	readonly party: Party;
}

const trips = new Map<string, KeptTrip>();
let release: Promise<unknown> = Promise.resolve();

function partyOf(headcount: number, known?: Party): Party {
	if (known && known.adults + known.children === headcount) return { ...known };
	return { adults: headcount, children: 0, infants: known?.infants ?? 0, pets: known?.pets ?? 0 };
}

export function keepTrip({ listing, start, end, guests }: Trip, party?: Party): void {
	trips.set(listing, { start, end, party: partyOf(guests, party ?? trips.get(listing)?.party) });
}

export function keptTrip(listing: string): KeptTrip | undefined {
	return trips.get(listing);
}

export function trackRelease(task: Promise<unknown>): void {
	release = Promise.allSettled([release, task]);
}

export async function releaseSettled(): Promise<void> {
	await release;
}
