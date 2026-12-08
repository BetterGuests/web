export interface DragSample {
	y: number;
	time: number;
}

export interface Release<Stage extends string> {
	start: Stage;
	top: number;
	velocity: number;
	delta: number;
}

const VELOCITY_WINDOW_MS = 100;
const LOOKAHEAD_MS = 180;
export const FLING_VELOCITY = 0.45;
export const STEP_DISTANCE = 40;
const BAND_STIFFNESS = 0.55;

// Pixels per millisecond over the last moments of the drag; positive is downward.
export function releaseVelocity(samples: readonly DragSample[], now: number): number {
	const recent = samples.filter((sample) => now - sample.time <= VELOCITY_WINDOW_MS);
	const first = recent[0];
	const last = recent[recent.length - 1];
	if (!first || !last || last.time <= first.time) return 0;
	return (last.y - first.y) / (last.time - first.time);
}

// Past either end the sheet still follows the finger, but with growing resistance.
export function resistedTop(raw: number, min: number, max: number, dimension: number): number {
	if (raw < min) return min - band(min - raw, dimension);
	if (raw > max) return max + band(raw - max, dimension);
	return raw;
}

function band(overshoot: number, dimension: number): number {
	return (1 - 1 / ((overshoot * BAND_STIFFNESS) / dimension + 1)) * dimension;
}

// Where the sheet settles. `order` runs from the highest stage (smallest top) to the lowest.
export function stageAfterRelease<Stage extends string>(
	order: readonly Stage[],
	tops: Record<Stage, number>,
	{ start, top, velocity, delta }: Release<Stage>
): Stage {
	const startIndex = order.indexOf(start);
	const projected = top + velocity * LOOKAHEAD_MS;
	let nearest = start;
	for (const stage of order) {
		if (Math.abs(tops[stage] - projected) < Math.abs(tops[nearest] - projected)) nearest = stage;
	}
	if (nearest !== start) return nearest;
	const flung = Math.abs(velocity) > FLING_VELOCITY;
	if (!flung && Math.abs(delta) <= STEP_DISTANCE) return start;
	const direction = flung ? Math.sign(velocity) : Math.sign(delta);
	return order[Math.min(order.length - 1, Math.max(0, startIndex + direction))] ?? start;
}
