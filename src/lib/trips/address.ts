import type { StayAddress } from './types.ts';

export function addressLines(address: StayAddress): string[] {
	const place = [address.city, [address.region, address.postalCode].filter(Boolean).join(' ')]
		.filter(Boolean)
		.join(', ');
	return [address.line1, address.line2, place].filter(Boolean);
}

export function mapsLink(address: StayAddress): string {
	const query = [...addressLines(address), address.countryCode].filter(Boolean).join(', ');
	return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
