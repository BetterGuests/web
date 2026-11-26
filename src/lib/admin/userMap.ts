import {
	centroidOf,
	countryCode,
	countryName,
	type Coordinates
} from '#lib/admin/countryCentroids.ts';

export interface MapMember {
	readonly id: string;
	readonly name: string;
	readonly imageUrl: string;
	readonly city: string;
	readonly country: string;
	readonly joinedAt: string;
	readonly lastActiveAt: string | null;
	readonly signIns30d: number;
}

export type EventKind = 'signed_in' | 'joined';

export interface MemberEvent {
	readonly kind: EventKind;
	readonly at: string;
	readonly memberId: string;
	readonly name: string;
	readonly city: string;
	readonly country: string;
	readonly device: string;
	readonly browser: string;
}

export interface ActivityDay {
	readonly date: string;
	readonly signIns: number;
	readonly joins: number;
}

export interface UserMapSummary {
	readonly total: number;
	readonly active7d: number;
	readonly joined30d: number;
	readonly unplaced: number;
	readonly truncated: boolean;
	readonly readAt: string;
	readonly members: readonly MapMember[];
	readonly events: readonly MemberEvent[];
	readonly days: readonly ActivityDay[];
}

export interface CountryCluster {
	readonly code: string;
	readonly name: string;
	readonly spot: Coordinates;
	readonly members: readonly MapMember[];
	readonly cities: readonly string[];
}

export function clusterByCountry(members: readonly MapMember[]): CountryCluster[] {
	const groups = new Map<string, MapMember[]>();
	for (const member of members) {
		const code = countryCode(member.country);
		if (!code || !centroidOf(code)) continue;
		const group = groups.get(code) ?? [];
		group.push(member);
		groups.set(code, group);
	}
	return [...groups.entries()]
		.map(([code, group]) => ({
			code,
			name: countryName(code),
			spot: centroidOf(code) ?? { lat: 0, lon: 0 },
			members: group,
			cities: topCities(group)
		}))
		.sort((a, b) => b.members.length - a.members.length || a.name.localeCompare(b.name));
}

const CITIES_SHOWN = 3;

function topCities(members: readonly MapMember[]): string[] {
	const counts = new Map<string, number>();
	for (const member of members) {
		if (member.city) counts.set(member.city, (counts.get(member.city) ?? 0) + 1);
	}
	return [...counts.entries()]
		.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
		.slice(0, CITIES_SHOWN)
		.map(([city]) => city);
}

export function placeLabel(member: MapMember): string {
	const code = countryCode(member.country);
	const country = code ? countryName(code) : member.country;
	if (member.city && country) return `${member.city}, ${country}`;
	return member.city || country || 'Unknown';
}
