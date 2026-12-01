import type { Rect, Size } from '#lib/identity/framing.ts';

export interface Frame extends Size {
	readonly luma: Int16Array;
}

export const OUTSIDE_PICTURE = -1;
export const SAMPLE_WIDTH = 320;
export const SAMPLE_MARGIN = 0.1;
export const SAMPLE_EVERY_MS = 160;
export const SETTLE_MS = 900;
const CARD_STEADY_FRAMES = 5;
const SELFIE_COUNTDOWN = 3;
const FRAMES_PER_COUNT = 5;

const EDGE_BAND = 0.08;
const EDGE_STEP = 18;
const EDGE_COVERAGE = 0.55;
const SIDES_NEEDED = 3;
const CORNER_SKIP = 0.1;
const TILTS = [-0.08, -0.06, -0.04, -0.02, 0, 0.02, 0.04, 0.06, 0.08];
const MOTION_LIMIT = 4.5;
const DARK_MEAN_LUMA = 60;
const GLARE_LUMA = 250;
const MAX_GLARE_FRACTION = 0.08;
const MIN_SHARPNESS = 40;
const DETAIL_STEP = 4;
const SUBJECT_DETAIL = 0.02;

function valueAt(luma: Int16Array, index: number): number {
	return luma[index] ?? OUTSIDE_PICTURE;
}

export function lumaFrame(rgba: Uint8ClampedArray, size: Size): Frame {
	const luma = new Int16Array(size.width * size.height);
	for (let at = 0; at < luma.length; at += 1) {
		const [red = 0, green = 0, blue = 0, alpha = 0] = rgba.subarray(at * 4, at * 4 + 4);
		luma[at] =
			alpha < 255 ? OUTSIDE_PICTURE : Math.round(0.299 * red + 0.587 * green + 0.114 * blue);
	}
	return { ...size, luma };
}

export function sampleGuide(frame: Size): Rect {
	const inset = SAMPLE_MARGIN / (1 + SAMPLE_MARGIN * 2);
	return {
		x: frame.width * inset,
		y: frame.height * inset,
		width: frame.width * (1 - inset * 2),
		height: frame.height * (1 - inset * 2)
	};
}

interface Side {
	readonly from: number;
	readonly to: number;
	readonly expected: number;
	readonly reach: number;
	readonly depth: number;
	readonly step: (along: number, across: number) => number;
}

function lineCoverage(side: Side, offset: number, tilt: number): number {
	const middle = (side.from + side.to) / 2;
	let hits = 0;
	for (let along = side.from; along < side.to; along += 1) {
		const across = Math.round(offset + tilt * (along - middle));
		for (let near = across - 1; near <= across + 1; near += 1) {
			if (near < 1 || near >= side.depth - 1) continue;
			if (side.step(along, near) >= EDGE_STEP) {
				hits += 1;
				break;
			}
		}
	}
	return hits / (side.to - side.from);
}

function hasEdge(side: Side): boolean {
	for (let offset = side.expected - side.reach; offset <= side.expected + side.reach; offset += 2) {
		for (const tilt of TILTS) {
			if (lineCoverage(side, offset, tilt) >= EDGE_COVERAGE) return true;
		}
	}
	return false;
}

function contrast(first: number, second: number): number {
	if (first === OUTSIDE_PICTURE || second === OUTSIDE_PICTURE) return 0;
	return Math.abs(first - second);
}

export function cardInFrame(frame: Frame, guide: Rect): boolean {
	const { luma, width, height } = frame;
	const rowStep = (x: number, y: number) =>
		contrast(valueAt(luma, (y - 1) * width + x), valueAt(luma, (y + 1) * width + x));
	const columnStep = (y: number, x: number) =>
		contrast(valueAt(luma, y * width + x - 1), valueAt(luma, y * width + x + 1));
	const across = (expected: number): Side => ({
		from: Math.round(guide.x + guide.width * CORNER_SKIP),
		to: Math.round(guide.x + guide.width * (1 - CORNER_SKIP)),
		expected: Math.round(expected),
		reach: Math.round(guide.height * EDGE_BAND),
		depth: height,
		step: rowStep
	});
	const down = (expected: number): Side => ({
		from: Math.round(guide.y + guide.height * CORNER_SKIP),
		to: Math.round(guide.y + guide.height * (1 - CORNER_SKIP)),
		expected: Math.round(expected),
		reach: Math.round(guide.width * EDGE_BAND),
		depth: width,
		step: columnStep
	});
	const sides = [
		across(guide.y),
		across(guide.y + guide.height),
		down(guide.x),
		down(guide.x + guide.width)
	];
	return sides.filter(hasEdge).length >= SIDES_NEEDED;
}

export function meanLuma(frame: Frame): number {
	let sum = 0;
	let count = 0;
	for (const value of frame.luma) {
		if (value === OUTSIDE_PICTURE) continue;
		sum += value;
		count += 1;
	}
	return count === 0 ? 0 : sum / count;
}

export function movement(previous: Frame, next: Frame): number {
	if (previous.width !== next.width || previous.height !== next.height) return Infinity;
	let sum = 0;
	for (let at = 0; at < next.luma.length; at += 1) {
		sum += Math.abs(valueAt(next.luma, at) - valueAt(previous.luma, at));
	}
	return sum / next.luma.length;
}

export function photoProblems(photo: Frame): string[] {
	const { luma, width, height } = photo;
	let sum = 0;
	let glare = 0;
	let edgeSum = 0;
	let edgeSquares = 0;
	let count = 0;
	for (let y = DETAIL_STEP; y < height - DETAIL_STEP; y += DETAIL_STEP) {
		for (let x = DETAIL_STEP; x < width - DETAIL_STEP; x += DETAIL_STEP) {
			const at = y * width + x;
			const center = valueAt(luma, at);
			sum += center;
			if (center >= GLARE_LUMA) glare += 1;
			const edge =
				valueAt(luma, at - DETAIL_STEP) +
				valueAt(luma, at + DETAIL_STEP) +
				valueAt(luma, at - DETAIL_STEP * width) +
				valueAt(luma, at + DETAIL_STEP * width) -
				4 * center;
			edgeSum += edge;
			edgeSquares += edge * edge;
			count += 1;
		}
	}
	if (count === 0) return ['blurry'];
	const mean = edgeSum / count;
	const problems: string[] = [];
	if (edgeSquares / count - mean * mean < MIN_SHARPNESS) problems.push('blurry');
	if (glare / count > MAX_GLARE_FRACTION) problems.push('glare');
	if (sum / count < DARK_MEAN_LUMA) problems.push('too_dark');
	return problems;
}

export function subjectInOval(frame: Frame, guide: Rect): boolean {
	const { luma, width, height } = frame;
	let detailed = 0;
	let count = 0;
	for (let y = 1; y < height - 1; y += 1) {
		for (let x = 1; x < width - 1; x += 1) {
			const across = (x - guide.x - guide.width / 2) / (guide.width / 2);
			const down = (y - guide.y - guide.height / 2) / (guide.height / 2);
			if (across * across + down * down > 1) continue;
			const at = y * width + x;
			const sideways = contrast(valueAt(luma, at - 1), valueAt(luma, at + 1));
			const upright = contrast(valueAt(luma, at - width), valueAt(luma, at + width));
			if (Math.max(sideways, upright) >= EDGE_STEP) detailed += 1;
			count += 1;
		}
	}
	return count > 0 && detailed / count >= SUBJECT_DETAIL;
}

export type Sighting = 'dark' | 'searching' | 'moving' | 'steady';
export type Subject = 'card' | 'selfie';

export function sighting(previous: Frame | null, next: Frame, subject: Subject): Sighting {
	if (meanLuma(next) < DARK_MEAN_LUMA) return 'dark';
	const present = subject === 'card' ? cardInFrame : subjectInOval;
	if (!present(next, sampleGuide(next))) return 'searching';
	if (!previous || movement(previous, next) > MOTION_LIMIT) return 'moving';
	return 'steady';
}

export function steadyCount(count: number, seen: Sighting): number {
	return seen === 'steady' ? count + 1 : 0;
}

export function framesNeeded(subject: Subject): number {
	return subject === 'card' ? CARD_STEADY_FRAMES : SELFIE_COUNTDOWN * FRAMES_PER_COUNT;
}

const SIGHTING_HINTS: Record<Subject, Record<Sighting, string>> = {
	card: {
		dark: 'It’s a bit dark. Try somewhere brighter.',
		searching: 'Fit your ID inside the frame',
		moving: 'Hold still',
		steady: 'Hold still'
	},
	selfie: {
		dark: 'It’s a bit dark. Try somewhere brighter.',
		searching: 'Fit your face inside the outline',
		moving: 'Look at the camera and hold still',
		steady: 'Hold still'
	}
};

export function captureHint(subject: Subject, seen: Sighting, count: number): string {
	const hint = SIGHTING_HINTS[subject][seen];
	if (subject === 'card' || seen !== 'steady') return hint;
	const left = Math.max(1, SELFIE_COUNTDOWN - Math.floor(count / FRAMES_PER_COUNT));
	return `${hint}… ${left}`;
}
