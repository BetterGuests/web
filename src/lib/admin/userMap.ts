import {
	centroidOf,
	countryCode,
	countryName,
	type Coordinates
} from '#lib/admin/countryCentroids.ts';

export interface MapMember {
	readonly id: string;
	readonly accountId: string;
	readonly name: string;
	readonly imageUrl: string;
	readonly city: string;
	readonly country: string;
	readonly joinedAt: string;
	readonly lastActiveAt: string | null;
	readonly signIns30d: number;
	readonly hasHistory: boolean;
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
	readonly active: number;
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

function searchable(text: string): string {
	return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function searchMembers(members: readonly MapMember[], query: string): readonly MapMember[] {
	const wanted = searchable(query);
	if (!wanted) return members;
	return members.filter(
		(member) =>
			searchable(member.name).includes(wanted) || searchable(placeLabel(member)).includes(wanted)
	);
}

export interface CityPoint {
	readonly key: string;
	readonly city: string;
	readonly countryCode: string;
	readonly countryName: string;
	readonly spot: Coordinates;
	readonly members: readonly MapMember[];
}

export function placeKey(city: string, country: string): string | null {
	const code = countryCode(country);
	if (!code) return null;
	const trimmed = city.trim();
	return trimmed ? `${trimmed.toLowerCase()}|${code}` : `|${code}`;
}

export function cityKey(member: MapMember): string | null {
	return placeKey(member.city, member.country);
}

export function cityPoints(
	members: readonly MapMember[],
	located: ReadonlyMap<string, Coordinates>
): CityPoint[] {
	const groups = new Map<string, MapMember[]>();
	for (const member of members) {
		const key = cityKey(member);
		if (!key) continue;
		const group = groups.get(key) ?? [];
		group.push(member);
		groups.set(key, group);
	}
	const points: CityPoint[] = [];
	for (const [key, group] of groups) {
		const [, code = ''] = key.split('|');
		const spot = located.get(key) ?? centroidOf(code);
		if (!spot) continue;
		points.push({
			key,
			city: group[0]?.city.trim() ?? '',
			countryCode: code,
			countryName: countryName(code),
			spot,
			members: group
		});
	}
	return points.sort((a, b) => b.members.length - a.members.length || a.key.localeCompare(b.key));
}
