export interface PillListing {
	id: string;
	title: string;
	city: string;
	lat: number;
	lon: number;
	nightly: number;
	image: string;
}

export interface GlobePill {
	id: string;
	city: string;
	lat: number;
	lon: number;
	nightly: number;
	image: string;
	count: number;
}

export interface Point {
	x: number;
	y: number;
}

const SAME_PLACE_DEGREES = 1.5;
const PILL_WIDTH = 100;
const PILL_HEIGHT = 42;
const REACH = [-3, -2, -1, 0, 1, 2, 3];
export const MAX_PILLS = 4;
const TEST_TITLE = /\btest\b/i;

const isShowable = (listing: PillListing) =>
	listing.nightly > 0 &&
	(listing.lat !== 0 || listing.lon !== 0) &&
	!TEST_TITLE.test(listing.title);

const isNear = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) =>
	Math.abs(a.lat - b.lat) <= SAME_PLACE_DEGREES && Math.abs(a.lon - b.lon) <= SAME_PLACE_DEGREES;

export function globePills(listings: readonly PillListing[]): GlobePill[] {
	const pills: GlobePill[] = [];
	const cheapestFirst = listings.filter(isShowable).sort((a, b) => a.nightly - b.nightly);
	for (const { id, city, lat, lon, nightly, image } of cheapestFirst) {
		const place = pills.find((pill) => isNear(pill, { lat, lon }));
		if (place) place.count += 1;
		else pills.push({ id, city, lat, lon, nightly, image, count: 1 });
	}
	return farApart(pills, MAX_PILLS);
}

const degreesBetween = (a: GlobePill, b: GlobePill) => Math.hypot(a.lat - b.lat, a.lon - b.lon);

function farApart(pills: readonly GlobePill[], limit: number): GlobePill[] {
	const chosen = pills.slice(0, 1);
	const rest = pills.slice(1);
	while (chosen.length < limit && rest.length > 0) {
		const room = rest.map((pill) =>
			Math.min(...chosen.map((other) => degreesBetween(pill, other)))
		);
		chosen.push(...rest.splice(room.indexOf(Math.max(...room)), 1));
	}
	return chosen;
}

const overlaps = (a: Point, b: Point) =>
	Math.abs(a.x - b.x) < PILL_WIDTH && Math.abs(a.y - b.y) < PILL_HEIGHT;

const SLOTS: readonly Point[] = REACH.flatMap((column) =>
	REACH.map((row) => ({ x: column * PILL_WIDTH, y: row * PILL_HEIGHT }))
).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));

export function spreadOffsets(points: readonly Point[]): [number, number][] {
	const placed: Point[] = [];
	return points.map((point) => {
		const shifted = (slot: Point) => ({ x: point.x + slot.x, y: point.y + slot.y });
		const slot = SLOTS.find((candidate) =>
			placed.every((other) => !overlaps(shifted(candidate), other))
		) ?? { x: 0, y: 0 };
		placed.push(shifted(slot));
		return [slot.x, slot.y];
	});
}
