import type { ConfettiOptions, FireworksOptions, Point } from './celebrateTypes.ts';

export const CONFETTI_PALETTE: readonly string[] = [
	'#EA580C',
	'#0071E3',
	'#EADFCB',
	'#6B5634',
	'#1F1B16',
	'#D9D1C4'
];
const FIREWORK_PALETTE: readonly string[] = ['#EA580C', '#0071E3', '#6B5634', '#1F1B16', '#EADFCB'];
const MAX_DELTA_SECONDS = 1 / 30;
const FADE_FRACTION = 0.35;
const MAX_PIXEL_RATIO = 2;
interface ParticleBase {
	x: number;
	y: number;
	px?: number;
	py?: number;
	vx: number;
	vy: number;
	age: number;
	life: number;
	color: string;
	drag: number;
	gravity: number;
}

interface ConfettiParticle extends ParticleBase {
	kind: 'confetti';
	w: number;
	h: number;
	round: boolean;
	rotation: number;
	spin: number;
	flip: number;
	flipSpeed: number;
	sway: number;
	swayRate: number;
}

interface SparkParticle extends ParticleBase {
	kind: 'spark';
	size: number;
}

interface RocketParticle extends ParticleBase {
	kind: 'rocket';
	palette: readonly string[];
}

type Particle = ConfettiParticle | SparkParticle | RocketParticle;

let particles: Particle[] = [];
let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let width = 0;
let height = 0;
let frame = 0;
let last = 0;
let waiting: (() => void)[] = [];
let timers: ReturnType<typeof setTimeout>[] = [];

export function prefersReducedMotion(): boolean {
	return (
		typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}

const random = (min: number, max: number): number => min + Math.random() * (max - min);
const pick = (list: readonly string[]): string =>
	list[Math.floor(Math.random() * list.length)] ?? '';

function resize(): void {
	if (!canvas || !ctx) return;
	const dpr = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
	width = window.innerWidth;
	height = window.innerHeight;
	canvas.width = Math.round(width * dpr);
	canvas.height = Math.round(height * dpr);
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function ensureCanvas(): void {
	if (canvas) return;
	canvas = document.createElement('canvas');
	canvas.setAttribute('aria-hidden', 'true');
	Object.assign(canvas.style, {
		position: 'fixed',
		inset: '0',
		width: '100vw',
		height: '100vh',
		pointerEvents: 'none',
		zIndex: '2147483000',
		margin: '0',
		padding: '0',
		border: '0',
		background: 'transparent',
		overflow: 'visible'
	});
	canvas.setAttribute('popover', 'manual');
	document.body.appendChild(canvas);
	if (typeof canvas.showPopover === 'function') canvas.showPopover();
	ctx = canvas.getContext('2d');
	resize();
	window.addEventListener('resize', resize);
}

function teardown(): void {
	cancelAnimationFrame(frame);
	frame = 0;
	window.removeEventListener('resize', resize);
	canvas?.remove();
	canvas = null;
	ctx = null;
	particles = [];
	const done = waiting;
	waiting = [];
	done.forEach((resolve) => {
		resolve();
	});
}

function drawConfetti(c: CanvasRenderingContext2D, p: ConfettiParticle, alpha: number): void {
	c.save();
	c.globalAlpha = alpha;
	c.translate(p.x, p.y);
	c.rotate(p.rotation);
	c.scale(1, Math.cos(p.flip));
	c.fillStyle = p.color;
	if (p.round) {
		c.beginPath();
		c.arc(0, 0, p.w / 2, 0, Math.PI * 2);
		c.fill();
	} else {
		c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
	}
	c.restore();
}

function updateConfetti(p: ConfettiParticle, dt: number): void {
	p.rotation += p.spin * dt;
	p.flip += p.flipSpeed * dt;
	p.x += Math.sin(p.age * p.swayRate) * p.sway * dt;
}

function drawStreak(c: CanvasRenderingContext2D, p: SparkParticle, alpha: number): void {
	const flicker = p.age > p.life * 0.6 ? random(0.4, 1) : 1;
	c.globalAlpha = alpha * flicker;
	c.strokeStyle = p.color;
	c.lineWidth = p.size;
	c.lineCap = 'round';
	c.beginPath();
	c.moveTo(p.px ?? p.x, p.py ?? p.y);
	c.lineTo(p.x, p.y);
	c.stroke();
	c.globalAlpha = 1;
}

function drawRocket(c: CanvasRenderingContext2D, p: RocketParticle): void {
	c.globalAlpha = 1;
	c.strokeStyle = p.color;
	c.lineWidth = 3;
	c.lineCap = 'round';
	c.beginPath();
	c.moveTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
	c.lineTo(p.x, p.y);
	c.stroke();
}

function drawParticle(c: CanvasRenderingContext2D, p: Particle, alpha: number): void {
	switch (p.kind) {
		case 'confetti':
			drawConfetti(c, p, alpha);
			break;
		case 'spark':
			drawStreak(c, p, alpha);
			break;
		case 'rocket':
			drawRocket(c, p);
			break;
	}
}

function updateParticle(p: Particle, dt: number): void {
	if (p.kind === 'confetti') updateConfetti(p, dt);
}

function spawn(batch: Particle[]): void {
	ensureCanvas();
	particles.push(...batch);
	if (!frame) {
		last = performance.now();
		frame = requestAnimationFrame(tick);
	}
}

function explode(rocket: RocketParticle): void {
	const { palette } = rocket;
	const count = Math.round(random(56, 76));
	const colors = [pick(palette), pick(palette)];
	const power = random(260, 380);
	const sparks: Particle[] = [];
	for (let i = 0; i < count; i++) {
		const angle = (Math.PI * 2 * i) / count + random(-0.08, 0.08);
		const speed = power * (i % 2 ? random(0.55, 0.75) : random(0.85, 1));
		sparks.push({
			kind: 'spark',
			x: rocket.x,
			y: rocket.y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed,
			age: 0,
			life: random(1.1, 1.7),
			color: colors[i % 2] ?? '',
			drag: 2.4,
			gravity: 160,
			size: i % 3 === 0 ? 3 : 2
		});
	}
	spawn(sparks);
}

function advance(p: Particle, dt: number): void {
	p.vx *= 1 - p.drag * dt;
	p.vy *= 1 - p.drag * dt;
	p.vy += p.gravity * dt;
	p.px = p.x;
	p.py = p.y;
	p.x += p.vx * dt;
	p.y += p.vy * dt;
	updateParticle(p, dt);
}

function tick(now: number): void {
	if (!ctx) return;
	const dt = Math.min((now - last) / 1000, MAX_DELTA_SECONDS);
	last = now;
	ctx.clearRect(0, 0, width, height);

	const current = particles;
	particles = [];
	const alive: Particle[] = [];
	for (const p of current) {
		p.age += dt;
		if (p.age >= p.life) {
			if (p.kind === 'rocket') explode(p);
			continue;
		}
		advance(p, dt);
		const remaining = 1 - p.age / p.life;
		const alpha = Math.min(1, remaining / FADE_FRACTION);
		drawParticle(ctx, p, alpha);
		alive.push(p);
	}
	particles = alive.concat(particles);

	if (particles.length === 0 && timers.length === 0) teardown();
	else frame = requestAnimationFrame(tick);
}

function finished(): Promise<void> {
	return new Promise((resolve) => waiting.push(resolve));
}

function confettiBatch(
	x: number,
	y: number,
	count: number,
	baseAngle: number,
	spread: number,
	power: number,
	palette: readonly string[]
): Particle[] {
	const batch: Particle[] = [];
	for (let i = 0; i < count; i++) {
		const t = count === 1 ? 0.5 : i / (count - 1);
		const angle = baseAngle - spread / 2 + spread * t + random(-spread / count, spread / count);
		const rad = (angle * Math.PI) / 180;
		const speed = power * random(0.55, 1);
		const round = i % 5 === 0;
		batch.push({
			kind: 'confetti',
			x,
			y,
			vx: Math.cos(rad) * speed,
			vy: Math.sin(rad) * speed,
			age: 0,
			life: random(2.4, 3.4),
			color: pick(palette),
			drag: 1.6,
			gravity: 820,
			w: round ? random(6, 8) : random(7, 11),
			h: random(4, 7),
			round,
			rotation: random(0, Math.PI * 2),
			spin: random(-8, 8),
			flip: random(0, Math.PI * 2),
			flipSpeed: random(6, 14),
			sway: random(20, 60),
			swayRate: random(3, 6)
		});
	}
	return batch;
}

function originPoint(origin: Element | Point): Point {
	if (origin instanceof Element) {
		const r = origin.getBoundingClientRect();
		return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
	}
	return origin;
}

export function confetti(options: ConfettiOptions = {}): Promise<void> {
	if (prefersReducedMotion()) return Promise.resolve();
	const { origin, count = 140, palette = CONFETTI_PALETTE } = options;
	ensureCanvas();
	const power = Math.max(900, height * 1.5);

	if (origin) {
		const { x, y } = originPoint(origin);
		spawn(confettiBatch(x, y, count, -90, 100, power * 0.95, palette));
	} else {
		const half = Math.round(count / 2);
		spawn([
			...confettiBatch(0, height, half, -62, 40, power, palette),
			...confettiBatch(width, height, count - half, -118, 40, power, palette)
		]);
	}
	return finished();
}

export function fireworks(options: FireworksOptions = {}): Promise<void> {
	if (prefersReducedMotion()) return Promise.resolve();
	const { shells = 6, palette = FIREWORK_PALETTE } = options;
	ensureCanvas();

	for (let i = 0; i < shells; i++) {
		const delay = i === 0 ? 0 : i * 380 + random(-120, 120);
		const timer = setTimeout(() => {
			timers = timers.filter((t) => t !== timer);
			if (!canvas) ensureCanvas();
			const x = width * (0.15 + 0.7 * ((i * 0.618) % 1)) + random(-30, 30);
			const peak = height * random(0.18, 0.38);
			const gravity = 900;
			const vy = -Math.sqrt(2 * gravity * (height - peak));
			spawn([
				{
					kind: 'rocket',
					x,
					y: height + 10,
					vx: random(-40, 40),
					vy,
					age: 0,
					life: Math.abs(vy) / gravity,
					color: palette[0] ?? '#EA580C',
					drag: 0,
					gravity,
					palette
				}
			]);
		}, delay);
		timers.push(timer);
	}
	return finished();
}
