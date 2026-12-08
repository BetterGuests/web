import { reducedMotion } from './motion.ts';

const SWEEP_MS = 560;
const MASK_SCALE = 2.5;
const MASK_CLEAR_UNTIL = 0.45;
const MASK_SOLID_FROM = 0.52;
const SWEEP_SPAN = MASK_SCALE - 1;
const SWEEP_SOFT_EDGE = SWEEP_SPAN - (MASK_SCALE * (MASK_CLEAR_UNTIL + MASK_SOLID_FROM)) / 2;
const RELEASE_JITTER_MS = 80;
const LIFE_MIN_MS = 650;
const LIFE_MAX_MS = 1100;
const MIN_GRAIN_SPACING = 2.5;
const MAX_GRAINS = 2800;
const GRAIN_SIZE_MIN = 1.2;
const GRAIN_SIZE_MAX = 2.6;
const DRIFT_ANGLE_DEG = -58;
const DRIFT_SPREAD_DEG = 38;
const SPEED_MIN = 0.03;
const SPEED_MAX = 0.13;
const LIFT = -0.00005;
const WOBBLE_PX = 3;
const INK_CHANCE = 0.45;
const MARGIN_SIDE = 80;
const MARGIN_TOP = 120;
const MAX_FRAME_MS = 32;
const FADE_OUT_MS = 160;
const FALLBACK_BUFFER_MS = 400;
const SHRINK_TO = 0.86;
const POP_MS = 220;
const POP_SCALE = 1.08;
const POP_EASING = 'cubic-bezier(0.34, 1.56, 0.64, 1)';

interface Grain {
	readonly x: number;
	readonly y: number;
	readonly releaseAt: number;
	readonly vx: number;
	readonly vy: number;
	readonly life: number;
	readonly size: number;
	readonly fill: string;
	readonly phase: number;
}

type Palette = (x: number, y: number) => string | null;

function shrinkAt(elapsed: number): number {
	const progress = Math.min(1, Math.max(0, elapsed / SWEEP_MS));
	return 1 - (1 - SHRINK_TO) * progress;
}

function shrink(bubble: HTMLElement): void {
	bubble.style.transformOrigin = 'center';
	bubble.animate([{ transform: 'scale(1)' }, { transform: `scale(${SHRINK_TO})` }], {
		duration: SWEEP_MS,
		easing: 'linear',
		fill: 'forwards'
	});
}

function random(min: number, max: number): number {
	return min + Math.random() * (max - min);
}

function insideRounded(
	x: number,
	y: number,
	width: number,
	height: number,
	radius: number
): boolean {
	const cx = Math.min(Math.max(x, radius), width - radius);
	const cy = Math.min(Math.max(y, radius), height - radius);
	return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
}

function textLines(bubble: HTMLElement, origin: DOMRect): DOMRect[] {
	const range = document.createRange();
	range.selectNodeContents(bubble);
	return [...range.getClientRects()].map(
		(line) => new DOMRect(line.left - origin.left, line.top - origin.top, line.width, line.height)
	);
}

function onText(lines: readonly DOMRect[], x: number, y: number): boolean {
	return lines.some(
		(line) => x >= line.left && x <= line.right && y >= line.top && y <= line.bottom
	);
}

function makeGrains(
	bubble: HTMLElement,
	rect: DOMRect,
	radius: number,
	colors: { surface: string; ink: string },
	palette: Palette | null
): Grain[] {
	const spacing = Math.max(MIN_GRAIN_SPACING, Math.sqrt((rect.width * rect.height) / MAX_GRAINS));
	const lines = textLines(bubble, rect);
	const grains: Grain[] = [];
	for (let y = spacing / 2; y < rect.height; y += spacing) {
		for (let x = spacing / 2; x < rect.width; x += spacing) {
			if (!insideRounded(x, y, rect.width, rect.height, radius)) continue;
			const angle =
				((DRIFT_ANGLE_DEG + random(-DRIFT_SPREAD_DEG, DRIFT_SPREAD_DEG)) * Math.PI) / 180;
			const speed = random(SPEED_MIN, SPEED_MAX);
			const releaseAt =
				(SWEEP_MS * (x / rect.width + SWEEP_SOFT_EDGE)) / SWEEP_SPAN + random(0, RELEASE_JITTER_MS);
			const scale = shrinkAt(releaseAt);
			grains.push({
				x: rect.width / 2 + (x + random(-spacing / 3, spacing / 3) - rect.width / 2) * scale,
				y: rect.height / 2 + (y + random(-spacing / 3, spacing / 3) - rect.height / 2) * scale,
				releaseAt,
				vx: Math.cos(angle) * speed,
				vy: Math.sin(angle) * speed,
				life: random(LIFE_MIN_MS, LIFE_MAX_MS),
				size: random(GRAIN_SIZE_MIN, GRAIN_SIZE_MAX),
				fill:
					palette?.(x, y) ??
					(onText(lines, x, y) && Math.random() < INK_CHANCE ? colors.ink : colors.surface),
				phase: random(0, Math.PI * 2)
			});
		}
	}
	return grains;
}

function sweepMask(bubble: HTMLElement): Animation {
	const gradient = `linear-gradient(90deg, transparent 0 ${MASK_CLEAR_UNTIL * 100}%, #000 ${MASK_SOLID_FROM * 100}% 100%)`;
	for (const prefix of ['', '-webkit-']) {
		bubble.style.setProperty(`${prefix}mask-image`, gradient);
		bubble.style.setProperty(`${prefix}mask-size`, `${MASK_SCALE * 100}% 100%`);
		bubble.style.setProperty(`${prefix}mask-repeat`, 'no-repeat');
	}
	return bubble.animate(
		[
			{ maskPosition: '100% 0', WebkitMaskPosition: '100% 0' },
			{ maskPosition: '0% 0', WebkitMaskPosition: '0% 0' }
		],
		{ duration: SWEEP_MS + RELEASE_JITTER_MS, easing: 'linear', fill: 'forwards' }
	);
}

function overlay(
	rect: DOMRect
): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } | null {
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d');
	if (!context) return null;
	const ratio = window.devicePixelRatio || 1;
	const width = rect.width + MARGIN_SIDE * 2;
	const height = rect.height + MARGIN_TOP + MARGIN_SIDE;
	canvas.width = Math.ceil(width * ratio);
	canvas.height = Math.ceil(height * ratio);
	Object.assign(canvas.style, {
		position: 'fixed',
		left: `${rect.left - MARGIN_SIDE}px`,
		top: `${rect.top - MARGIN_TOP}px`,
		width: `${width}px`,
		height: `${height}px`,
		pointerEvents: 'none',
		zIndex: '60'
	});
	canvas.setAttribute('aria-hidden', 'true');
	context.scale(ratio, ratio);
	context.translate(MARGIN_SIDE, MARGIN_TOP);
	document.body.append(canvas);
	return { canvas, context };
}

function bucket(grains: readonly Grain[]): Map<string, Grain[]> {
	const groups = new Map<string, Grain[]>();
	for (const grain of grains) {
		const group = groups.get(grain.fill);
		if (group) group.push(grain);
		else groups.set(grain.fill, [grain]);
	}
	return groups;
}

function drawGrains(
	context: CanvasRenderingContext2D,
	groups: ReadonlyMap<string, readonly Grain[]>,
	elapsed: number
): void {
	for (const [fill, grains] of groups) {
		context.fillStyle = fill;
		for (const grain of grains) {
			const age = elapsed - grain.releaseAt;
			if (age < 0 || age > grain.life) continue;
			const progress = age / grain.life;
			const x = grain.x + grain.vx * age + Math.sin(grain.phase + age / 140) * WOBBLE_PX * progress;
			const y = grain.y + grain.vy * age + 0.5 * LIFT * age * age;
			const size = grain.size * (1 - progress * 0.5);
			context.globalAlpha = (1 - progress) ** 1.6;
			context.fillRect(x - size / 2, y - size / 2, size, size);
		}
	}
	context.globalAlpha = 1;
}

const SAMPLE_SIZE = 24;
const SAMPLE_TIMEOUT_MS = 350;

async function bitmapOf(image: HTMLImageElement): Promise<HTMLImageElement | ImageBitmap | null> {
	if (!image.complete || image.naturalWidth === 0) return null;
	const probe = document.createElement('canvas').getContext('2d');
	if (!probe) return null;
	try {
		probe.drawImage(image, 0, 0, 1, 1);
		probe.getImageData(0, 0, 1, 1);
		return image;
	} catch {
		// Cross-origin without CORS headers: try a CORS fetch, which the cache usually serves.
	}
	try {
		const response = await fetch(image.currentSrc || image.src, { mode: 'cors' });
		return await createImageBitmap(await response.blob());
	} catch {
		return null;
	}
}

interface Sampled {
	readonly box: DOMRect;
	readonly data: Uint8ClampedArray;
}

async function sampleImage(image: HTMLImageElement, origin: DOMRect): Promise<Sampled | null> {
	const source = await bitmapOf(image);
	if (!source) return null;
	const canvas = document.createElement('canvas');
	canvas.width = SAMPLE_SIZE;
	canvas.height = SAMPLE_SIZE;
	const context = canvas.getContext('2d', { willReadFrequently: true });
	if (!context) return null;
	const box = image.getBoundingClientRect();
	const width = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
	const height = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
	const cover = Math.max(box.width / width, box.height / height);
	const cropW = box.width / cover;
	const cropH = box.height / cover;
	try {
		context.drawImage(
			source,
			(width - cropW) / 2,
			(height - cropH) / 2,
			cropW,
			cropH,
			0,
			0,
			SAMPLE_SIZE,
			SAMPLE_SIZE
		);
		return {
			box: new DOMRect(box.left - origin.left, box.top - origin.top, box.width, box.height),
			data: context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data
		};
	} catch {
		return null;
	}
}

async function photoPalette(root: HTMLElement, origin: DOMRect): Promise<Palette | null> {
	const images = [...root.querySelectorAll('img')];
	if (images.length === 0) return null;
	const work = Promise.all(images.map((image) => sampleImage(image, origin)));
	const timeout = new Promise<null>((done) => {
		setTimeout(done, SAMPLE_TIMEOUT_MS, null);
	});
	const found = await Promise.race([work, timeout]);
	const samples = (found ?? []).filter((sample): sample is Sampled => sample !== null);
	if (samples.length === 0) return null;
	return (x, y) => {
		const hit = samples.find(
			({ box }) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
		);
		if (!hit) return null;
		const column = Math.min(
			SAMPLE_SIZE - 1,
			Math.floor(((x - hit.box.left) / hit.box.width) * SAMPLE_SIZE)
		);
		const row = Math.min(
			SAMPLE_SIZE - 1,
			Math.floor(((y - hit.box.top) / hit.box.height) * SAMPLE_SIZE)
		);
		const at = (row * SAMPLE_SIZE + column) * 4;
		return `rgb(${hit.data[at]} ${hit.data[at + 1]} ${hit.data[at + 2]})`;
	};
}

function visible(rect: DOMRect): boolean {
	return (
		document.visibilityState === 'visible' &&
		rect.bottom > 0 &&
		rect.top < window.innerHeight &&
		rect.width > 0 &&
		rect.height > 0
	);
}

async function pop(bubble: HTMLElement): Promise<void> {
	bubble.style.transformOrigin = 'center';
	await bubble
		.animate(
			[
				{ transform: 'scale(1)' },
				{ transform: `scale(${POP_SCALE})`, offset: 0.45 },
				{ transform: 'scale(1)' }
			],
			{ duration: POP_MS, easing: POP_EASING }
		)
		.finished.catch(() => undefined);
}

export interface SnapOptions {
	readonly ondissolve?: (seconds: number) => void;
	readonly onsweep?: (milliseconds: number) => void;
	/** Dust the element's photos in their own colors instead of one flat surface color. */
	readonly photos?: boolean;
}

export async function snapAway(bubble: HTMLElement, options: SnapOptions = {}): Promise<void> {
	const rect = bubble.getBoundingClientRect();
	if (reducedMotion() || !visible(rect)) {
		await bubble
			.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_OUT_MS, fill: 'forwards' })
			.finished.catch(() => undefined);
		return;
	}
	const style = getComputedStyle(bubble);
	const colors = { surface: style.backgroundColor, ink: style.color };
	const radius = Math.min(parseFloat(style.borderTopLeftRadius) || 0, rect.height / 2);
	const palette = options.photos ? await photoPalette(bubble, rect) : null;
	const grains = makeGrains(bubble, rect, radius, colors, palette);
	const groups = bucket(grains);
	const layer = overlay(rect);
	if (!layer) return;
	const { canvas, context } = layer;
	const end = Math.max(...grains.map((grain) => grain.releaseAt + grain.life), SWEEP_MS);
	await pop(bubble);
	options.ondissolve?.(end / 1000);
	shrink(bubble);
	sweepMask(bubble);
	options.onsweep?.(SWEEP_MS + RELEASE_JITTER_MS);

	await new Promise<void>((resolve) => {
		let elapsed = 0;
		let previous = performance.now();
		let done = false;
		const finish = () => {
			if (done) return;
			done = true;
			clearTimeout(fallback);
			canvas.remove();
			resolve();
		};
		const fallback = setTimeout(finish, end + FALLBACK_BUFFER_MS);
		const frame = (now: number) => {
			if (done) return;
			elapsed += Math.min(MAX_FRAME_MS, now - previous);
			previous = now;
			context.clearRect(-MARGIN_SIDE, -MARGIN_TOP, canvas.width, canvas.height);
			drawGrains(context, groups, elapsed);
			if (elapsed < end) {
				requestAnimationFrame(frame);
				return;
			}
			finish();
		};
		requestAnimationFrame(frame);
	});
}
