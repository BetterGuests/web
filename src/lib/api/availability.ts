import { api } from '#lib/api/api.ts';
import { parseBooked, type BookedRange } from '#lib/stays/availability.ts';

export async function loadBooked(listingId: string): Promise<BookedRange[]> {
	return parseBooked(await api(`/api/v1/listings/${encodeURIComponent(listingId)}/booked-dates`));
}
