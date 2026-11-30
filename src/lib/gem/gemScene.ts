const PICTURE = { width: 836, height: 696 };
const HALF = PICTURE.width / 2;

export const GEM_ASPECT = PICTURE.width / PICTURE.height;
export const HALF_HEIGHT = PICTURE.height / PICTURE.width;
export const VERTEX_FLOATS = 9;

const OUTLINE: readonly (readonly [number, number])[] = [
	[411, 694],
	[210, 470],
	[12, 258],
	[4, 238],
	[20, 214],
	[100, 120],
	[204, 32],
	[330, 14],
	[464, 2],
	[560, 12],
	[652, 32],
	[742, 122],
	[820, 206],
	[834, 228],
	[822, 254],
	[622, 476]
];
const CROWN: readonly [number, number] = [418, 262];
const INNER_REACH = 0.56;
const INNER_DEPTH = 0.34;
const APEX_DEPTH = 0.46;

export const SPIN_DELAY_MS = 150;
const SPIN_MS = 1100;
export const SPIN_END_MS = SPIN_DELAY_MS + SPIN_MS;
export const JUMP_PX = 4;
const CYCLE_MS = 4000;
const GLINT_START_MS = 1500;
const GLINT_MS = 1200;
const FLASH_START_MS = 2200;
const FLASH_MS = 800;
const BURST_MS = 900;
const TWINKLE_MS = 1000;

type Point = readonly [number, number, number];

export interface GemMesh {
	readonly vertices: Float32Array;
	readonly count: number;
	readonly facets: number;
}

export interface GemPose {
	readonly angle: number;
	readonly lift: number;
	readonly motion: number;
	readonly shine: number | null;
	readonly glint: number | null;
	readonly flash: number;
	readonly flashCycle: number;
}

export interface Sparkle {
	readonly x: number;
	readonly y: number;
	readonly size: number;
	readonly alpha: number;
	readonly warmth: number;
}

function toModel([px, py]: readonly [number, number], depth: number): Point {
	return [(px - HALF) / HALF, (PICTURE.height / 2 - py) / HALF, depth];
}

function textureAt([x, y]: Point): [number, number] {
	const clamp = (value: number) => Math.min(1, Math.max(0, value));
	return [clamp((x + 1) / 2), clamp((HALF_HEIGHT - y) / (2 * HALF_HEIGHT))];
}

function outwardNormal(a: Point, b: Point, c: Point): Point {
	const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
	const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
	const n = [
		u[1] * v[2] - u[2] * v[1],
		u[2] * v[0] - u[0] * v[2],
		u[0] * v[1] - u[1] * v[0]
	] as const;
	const outward =
		n[0] * (a[0] + b[0] + c[0]) + n[1] * (a[1] + b[1] + c[1]) + n[2] * (a[2] + b[2] + c[2]);
	const length = Math.hypot(...n) * (outward < 0 ? -1 : 1);
	return [n[0] / length, n[1] / length, n[2] / length];
}

function sideTriangles(side: 1 | -1): [Point, Point, Point][] {
	const rim = OUTLINE.map((point) => toModel(point, 0));
	const inner = OUTLINE.map(([px, py]) =>
		toModel(
			[CROWN[0] + (px - CROWN[0]) * INNER_REACH, CROWN[1] + (py - CROWN[1]) * INNER_REACH],
			side * INNER_DEPTH
		)
	);
	const apex = toModel(CROWN, side * APEX_DEPTH);
	return rim.flatMap((point, index): [Point, Point, Point][] => {
		const next = (index + 1) % rim.length;
		const rimNext = rim[next] ?? point;
		const here = inner[index] ?? apex;
		const there = inner[next] ?? apex;
		return [
			[point, rimNext, here],
			[rimNext, there, here],
			[here, there, apex]
		];
	});
}

export function gemMesh(): GemMesh {
	const triangles = [...sideTriangles(1), ...sideTriangles(-1)];
	const values = triangles.flatMap(([a, b, c], facet) => {
		const normal = outwardNormal(a, b, c);
		return [a, b, c].flatMap((corner) => [...corner, ...textureAt(corner), ...normal, facet]);
	});
	return {
		vertices: new Float32Array(values),
		count: triangles.length * 3,
		facets: triangles.length / 2
	};
}

const easeInOut = (progress: number) =>
	progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;

function phase(ms: number, start: number, length: number): number | null {
	if (ms < start) return null;
	const progress = ((ms - start) % CYCLE_MS) / length;
	return progress <= 1 ? progress : null;
}

const pulse = (progress: number | null) => (progress === null ? 0 : Math.sin(progress * Math.PI));

export function gemPose(ms: number | null): GemPose {
	if (ms === null) {
		return { angle: 0, lift: 0, motion: 0, shine: null, glint: null, flash: 0, flashCycle: 0 };
	}
	const progress = Math.min(1, Math.max(0, (ms - SPIN_DELAY_MS) / SPIN_MS));
	const spinning = progress > 0 && progress < 1;
	const arc = spinning ? Math.sin(progress * Math.PI) : 0;
	return {
		angle: -2 * Math.PI * (1 - easeInOut(progress)),
		lift: JUMP_PX * arc,
		motion: Math.min(1, arc * 2),
		shine: spinning ? easeInOut(progress) : null,
		glint: phase(ms, GLINT_START_MS, GLINT_MS),
		flash: pulse(phase(ms, FLASH_START_MS, FLASH_MS)),
		flashCycle: Math.max(0, Math.floor((ms - FLASH_START_MS) / CYCLE_MS))
	};
}

const BURSTS = [
	{ x: -0.82, y: 0.52, size: 0.3, delay: 700 },
	{ x: -0.42, y: 0.84, size: 0.19, delay: 860 },
	{ x: 0.66, y: 0.74, size: 0.34, delay: 780 },
	{ x: 0.86, y: -0.06, size: 0.2, delay: 980 },
	{ x: -0.7, y: -0.58, size: 0.23, delay: 920 },
	{ x: 0.46, y: -0.76, size: 0.17, delay: 1060 }
];

const TWINKLES = [
	{ x: -0.34, y: 0.42, size: 0.26, delay: 2100 },
	{ x: 0.28, y: 0.3, size: 0.2, delay: 3700 }
];

export function sparklesAt(ms: number | null): Sparkle[] {
	if (ms === null) return [];
	const bursting = BURSTS.map(({ delay, ...spark }) => {
		const progress = (ms - delay) / BURST_MS;
		const alpha = progress >= 0 && progress <= 1 ? pulse(progress) : 0;
		return { ...spark, size: spark.size * alpha, alpha, warmth: 1 };
	});
	const twinkling = TWINKLES.map(({ delay, ...spark }) => {
		const alpha = pulse(phase(ms, delay, TWINKLE_MS));
		return { ...spark, size: spark.size * alpha, alpha, warmth: 0 };
	});
	return [...bursting, ...twinkling].filter((spark) => spark.alpha > 0.01);
}
