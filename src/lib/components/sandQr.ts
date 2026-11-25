import { rasterizeSvgMarkup } from '#lib/components/svgRaster.ts';

export const SAND_PAD = { top: 70, right: 110, bottom: 30, left: 30 } as const;

const SAMPLE_STEP = 4;
const ALPHA_THRESHOLD = 24;
const SAND_TINT = 0.6;
const CARD_RADIUS = 22;
const FALLBACK_ACCENT: Rgb = [234, 88, 12];
const FORM_SECONDS = 1.4;
const FORM_MAX_DELAY = 0.6;
const FORM_TRAVEL_SECONDS = 0.8;
const FORM_MIN_DISTANCE = 30;
const FORM_MAX_DISTANCE = 110;
const GHOST_COUNT = 170;
const EDGE_BAND = 0.2;
const GHOST_MIN_LIFE = 1.6;
const GHOST_MAX_LIFE = 3.2;
const GHOST_ALPHA = 0.95;
const VANISH_SWEEP_SECONDS = 1.2;
const VANISH_JITTER_SECONDS = 0.4;
const VANISH_MIN_LIFE = 0.9;
const VANISH_MAX_LIFE = 1.7;
const VANISH_TOTAL_SECONDS = VANISH_SWEEP_SECONDS + VANISH_JITTER_SECONDS + VANISH_MAX_LIFE;
const MAX_FRAME_SECONDS = 0.05;
const FULL_TURN = Math.PI * 2;

type Rgb = [number, number, number];
type Mode = 'forming' | 'idle' | 'vanishing' | 'done';

interface Grain {
	homeX: number;
	homeY: number;
	color: string;
	alpha: number;
	vx: number;
	vy: number;
	phase: number;
	formDelay: number;
	formDX: number;
	formDY: number;
	vanishDelay: number;
	vanishLife: number;
	started: boolean;
}

interface Ghost {
	grain: Grain;
	age: number;
	life: number;
}

export interface SandQrOptions {
	canvas: HTMLCanvasElement;
	markup: string;
	size: number;
	accent: string;
	onReady: () => void;
	onVanished: () => void;
}

export interface SandQr {
	vanish: () => void;
	destroy: () => void;
}

function between(min: number, max: number): number {
	return min + Math.random() * (max - min);
}

function parseColor(value: string): Rgb {
	const probe = document.createElement('canvas').getContext('2d');
	if (!probe) return FALLBACK_ACCENT;
	probe.fillStyle = '#000000';
	probe.fillStyle = value;
	const normalized = probe.fillStyle;
	if (!normalized.startsWith('#') || normalized.length !== 7) return FALLBACK_ACCENT;
	return [
		parseInt(normalized.slice(1, 3), 16),
		parseInt(normalized.slice(3, 5), 16),
		parseInt(normalized.slice(5, 7), 16)
	];
}

function sandColor(red: number, green: number, blue: number, accent: Rgb): string {
	const mix = (from: number, to: number) => Math.round(from + (to - from) * SAND_TINT);
	return `rgb(${mix(red, accent[0])},${mix(green, accent[1])},${mix(blue, accent[2])})`;
}

function roundedCard(source: HTMLCanvasElement, ratio: number): HTMLCanvasElement {
	const card = document.createElement('canvas');
	card.width = source.width;
	card.height = source.height;
	const context = card.getContext('2d');
	if (!context) return source;
	context.beginPath();
	context.roundRect(0, 0, card.width, card.height, CARD_RADIUS * ratio);
	context.clip();
	context.drawImage(source, 0, 0);
	return card;
}

function sampleGrains(card: HTMLCanvasElement, size: number, ratio: number, accent: Rgb): Grain[] {
	const context = card.getContext('2d');
	if (!context) return [];
	const { data } = context.getImageData(0, 0, card.width, card.height);
	const grains: Grain[] = [];
	for (let cellY = 0; cellY < size; cellY += SAMPLE_STEP) {
		for (let cellX = 0; cellX < size; cellX += SAMPLE_STEP) {
			const centerX = cellX + SAMPLE_STEP / 2;
			const centerY = cellY + SAMPLE_STEP / 2;
			const offset = (Math.floor(centerY * ratio) * card.width + Math.floor(centerX * ratio)) * 4;
			const alpha = data[offset + 3] ?? 0;
			if (alpha < ALPHA_THRESHOLD) continue;
			const distance = between(FORM_MIN_DISTANCE, FORM_MAX_DISTANCE);
			grains.push({
				homeX: centerX,
				homeY: centerY,
				color: sandColor(data[offset] ?? 0, data[offset + 1] ?? 0, data[offset + 2] ?? 0, accent),
				alpha: alpha / 255,
				vx: between(10, 55),
				vy: between(-70, -8),
				phase: between(0, FULL_TURN),
				formDelay: between(0, FORM_MAX_DELAY),
				formDX: distance,
				formDY: -between(10, distance),
				vanishDelay: 0,
				vanishLife: between(VANISH_MIN_LIFE, VANISH_MAX_LIFE),
				started: false
			});
		}
	}
	return grains;
}

function drawDust(
	context: CanvasRenderingContext2D,
	grain: Grain,
	age: number,
	life: number,
	alphaScale: number
) {
	const progress = age / life;
	const travel = age * (1 + 0.7 * age);
	const x =
		SAND_PAD.left + grain.homeX + grain.vx * travel + Math.sin(age * 3 + grain.phase) * 5 * age;
	const y =
		SAND_PAD.top + grain.homeY + grain.vy * travel + Math.cos(age * 2.4 + grain.phase) * 4 * age;
	const size = SAMPLE_STEP * (1 - 0.55 * progress);
	context.globalAlpha = grain.alpha * alphaScale * (1 - progress) ** 1.3;
	context.fillStyle = grain.color;
	context.fillRect(x - size / 2, y - size / 2, size, size);
}

export function startSandQr(options: SandQrOptions): SandQr {
	const { canvas, markup, size, onReady, onVanished } = options;
	let destroyed = false;
	let broken = false;
	let vanishRequested = false;
	let frameId = 0;
	let stopObserving: (() => void) | undefined;

	async function init() {
		const ratio = window.devicePixelRatio || 1;
		const context = canvas.getContext('2d');
		if (!context) throw new Error('Canvas is not available.');
		const accent = parseColor(options.accent);
		const raster = await rasterizeSvgMarkup(markup, size, size, ratio);
		if (destroyed) return;
		const card = roundedCard(raster, ratio);
		const grains = sampleGrains(card, size, ratio, accent);
		const remaining = document.createElement('canvas');
		remaining.width = card.width;
		remaining.height = card.height;
		const remainingContext = remaining.getContext('2d');
		if (!remainingContext) throw new Error('Canvas is not available.');

		const width = size + SAND_PAD.left + SAND_PAD.right;
		const height = size + SAND_PAD.top + SAND_PAD.bottom;
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(height * ratio);
		context.setTransform(ratio, 0, 0, ratio, 0, 0);

		const edgeGrains = grains.filter(
			(grain) => grain.homeY < size * EDGE_BAND || grain.homeX > size * (1 - EDGE_BAND)
		);
		const sources = edgeGrains.length > 0 ? edgeGrains : grains;
		const [firstGrain] = grains;
		if (!firstGrain) throw new Error('The code has nothing to animate.');
		const pickSource = (): Grain =>
			sources[Math.floor(Math.random() * sources.length)] ?? firstGrain;
		const ghosts: Ghost[] = Array.from({ length: GHOST_COUNT }, () => {
			const life = between(GHOST_MIN_LIFE, GHOST_MAX_LIFE);
			return { grain: pickSource(), age: Math.random() * life, life };
		});

		let mode: Mode = 'forming';
		let clock = 0;
		let vanishClock = 0;
		let last = 0;

		function beginVanish() {
			mode = 'vanishing';
			vanishClock = 0;
			remainingContext?.clearRect(0, 0, remaining.width, remaining.height);
			remainingContext?.drawImage(card, 0, 0);
			for (const grain of grains) {
				grain.vanishDelay =
					(grain.homeX / size) * VANISH_SWEEP_SECONDS + Math.random() * VANISH_JITTER_SECONDS;
				grain.started = false;
			}
		}

		function drawForming() {
			for (const grain of grains) {
				const travel = Math.min(1, Math.max(0, (clock - grain.formDelay) / FORM_TRAVEL_SECONDS));
				const eased = 1 - (1 - travel) ** 3;
				context?.beginPath();
				if (context) {
					context.globalAlpha = eased * grain.alpha;
					context.fillStyle = grain.color;
					context.fillRect(
						SAND_PAD.left + grain.homeX + grain.formDX * (1 - eased) - SAMPLE_STEP / 2,
						SAND_PAD.top + grain.homeY + grain.formDY * (1 - eased) - SAMPLE_STEP / 2,
						SAMPLE_STEP,
						SAMPLE_STEP
					);
				}
			}
			if (clock >= FORM_SECONDS) mode = 'idle';
		}

		function drawIdle(delta: number) {
			if (!context) return;
			context.globalAlpha = 1;
			context.drawImage(card, SAND_PAD.left, SAND_PAD.top, size, size);
			for (const ghost of ghosts) {
				ghost.age += delta;
				if (ghost.age >= ghost.life) {
					ghost.age = 0;
					ghost.life = between(GHOST_MIN_LIFE, GHOST_MAX_LIFE);
					ghost.grain = pickSource();
				}
				drawDust(context, ghost.grain, ghost.age, ghost.life, GHOST_ALPHA);
			}
			context.globalAlpha = 1;
		}

		function drawVanishing(delta: number) {
			if (!context) return;
			vanishClock += delta;
			for (const grain of grains) {
				if (!grain.started && vanishClock >= grain.vanishDelay) {
					grain.started = true;
					remainingContext?.clearRect(
						(grain.homeX - SAMPLE_STEP / 2) * ratio,
						(grain.homeY - SAMPLE_STEP / 2) * ratio,
						SAMPLE_STEP * ratio,
						SAMPLE_STEP * ratio
					);
				}
			}
			context.globalAlpha = 1;
			context.drawImage(remaining, SAND_PAD.left, SAND_PAD.top, size, size);
			for (const grain of grains) {
				const age = vanishClock - grain.vanishDelay;
				if (grain.started && age < grain.vanishLife)
					drawDust(context, grain, age, grain.vanishLife, 1);
			}
			context.globalAlpha = 1;
			if (vanishClock >= VANISH_TOTAL_SECONDS) {
				mode = 'done';
				onVanished();
			}
		}

		function frame(now: number) {
			const delta = Math.min((now - last) / 1000, MAX_FRAME_SECONDS);
			last = now;
			clock += delta;
			context?.clearRect(0, 0, width, height);
			if (vanishRequested && mode !== 'vanishing' && mode !== 'done') beginVanish();
			if (mode === 'forming') drawForming();
			else if (mode === 'idle') drawIdle(delta);
			else if (mode === 'vanishing') drawVanishing(delta);
			frameId = mode === 'done' ? 0 : requestAnimationFrame(frame);
		}

		function play() {
			if (frameId || mode === 'done') return;
			last = performance.now();
			frameId = requestAnimationFrame(frame);
		}

		function pause() {
			cancelAnimationFrame(frameId);
			frameId = 0;
		}

		const observer = new IntersectionObserver(([entry]) => {
			if (entry?.isIntersecting) play();
			else pause();
		});
		observer.observe(canvas);
		stopObserving = () => {
			pause();
			observer.disconnect();
		};
		onReady();
		play();
	}

	void init().catch(() => {
		broken = true;
		if (vanishRequested && !destroyed) onVanished();
	});

	return {
		vanish() {
			vanishRequested = true;
			if (broken) onVanished();
		},
		destroy() {
			destroyed = true;
			stopObserving?.();
		}
	};
}
