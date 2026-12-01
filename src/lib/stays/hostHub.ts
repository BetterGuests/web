import { createContext } from 'svelte';
import type { BookingDetail } from '#lib/api/bookings.ts';
import type { Conversation } from '#lib/api/messages.ts';
import type { BlockedDates } from '#lib/stays/calendarSync.ts';
import type { HostListing } from '#lib/stays/hostListings.ts';

export interface HostHub {
	readonly listings: readonly HostListing[];
	readonly bookings: readonly BookingDetail[];
	readonly conversations: readonly Conversation[];
	readonly blocks: Readonly<Record<string, readonly BlockedDates[]>>;
	refresh: () => Promise<void>;
	forget: (ids: readonly string[]) => void;
	showBlocks: (listingId: string, dates: BlockedDates[]) => void;
}

export const [getHostHub, setHostHub] = createContext<HostHub>();
