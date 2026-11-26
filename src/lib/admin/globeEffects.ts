import type { Coordinates } from '#lib/admin/countryCentroids.ts';
import type { FeedTone } from '#lib/admin/feed.ts';

export interface GlobeEffect {
	readonly to: Coordinates;
	readonly from: Coordinates | null;
	readonly tone: FeedTone;
	readonly firework: boolean;
}

export const TONE_COLORS: Record<FeedTone, string> = {
	member: '#23a55a',
	booking: '#5aa9e6',
	money: '#e8b04a',
	listing: '#f97316',
	alert: '#e5484d'
};

const ARC_STEPS = 64;
const FULL_TURN = 360;
const HALF_TURN = 180;
const RADIANS = Math.PI / HALF_TURN;
const FIREWORK_SPARKS = 12;

function toVector({ lat, lon }: Coordinates): [number, number, number] {
	const phi = lat * RADIANS;
	const lambda = lon * RADIANS;
	return [Math.cos(phi) * Math.cos(lambda), Math.cos(phi) * Math.sin(lambda), Math.sin(phi)];
}

function toCoordinates([x, y, z]: [number, number, number]): Coordinates {
	return { lat: Math.atan2(z, Math.hypot(x, y)) / RADIANS, lon: Math.atan2(y, x) / RADIANS };
}

export function greatCircle(
	from: Coordinates,
	to: Coordinates,
	steps = ARC_STEPS
): [number, number][] {
	const a = toVector(from);
	const b = toVector(to);
	const dot = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
	const angle = Math.acos(dot);
	const points: [number, number][] = [];
	let previousLon: number | null = null;
	for (let step = 0; step <= steps; step++) {
		const t = step / steps;
		const weightA = angle === 0 ? 1 - t : Math.sin((1 - t) * angle) / Math.sin(angle);
		const weightB = angle === 0 ? t : Math.sin(t * angle) / Math.sin(angle);
		const point = toCoordinates([
			weightA * a[0] + weightB * b[0],
			weightA * a[1] + weightB * b[1],
			weightA * a[2] + weightB * b[2]
		]);
		let lon = point.lon;
		if (previousLon !== null) {
			while (lon - previousLon > HALF_TURN) lon -= FULL_TURN;
			while (previousLon - lon > HALF_TURN) lon += FULL_TURN;
		}
		previousLon = lon;
		points.push([lon, point.lat]);
	}
	return points;
}

export function beamElement(tone: FeedTone, firework: boolean): HTMLElement {
	const holder = document.createElement('div');
	const beam = document.createElement('div');
	beam.className = 'event-beam';
	beam.style.setProperty('--tone', TONE_COLORS[tone]);
	const ring = document.createElement('span');
	ring.className = 'event-ring';
	const line = document.createElement('span');
	line.className = 'event-line';
	beam.append(ring, line);
	if (firework) {
		const burst = document.createElement('span');
		burst.className = 'event-burst';
		for (let index = 0; index < FIREWORK_SPARKS; index++) {
			const spark = document.createElement('span');
			spark.style.setProperty('--turn', `${(index / FIREWORK_SPARKS) * FULL_TURN}deg`);
			burst.append(spark);
		}
		beam.append(burst);
	}
	holder.append(beam);
	return holder;
}
