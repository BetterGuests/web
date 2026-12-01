import type {
	ConfettiOptions,
	FireworksOptions,
	MoneyRainOptions,
	Point
} from './celebrateTypes.ts';

export const CONFETTI_PALETTE: readonly string[] = [
	'#EA580C',
	'#0071E3',
	'#EADFCB',
	'#6B5634',
	'#1F1B16',
	'#D9D1C4'
];
const FIREWORK_PALETTE: readonly string[] = ['#EA580C', '#0071E3', '#6B5634', '#1F1B16', '#EADFCB'];
const MONEY: Readonly<
	Record<'bill' | 'billInk' | 'billEdge' | 'coin' | 'coinRim' | 'coinInk', string>
> = {
	bill: '#DCFCE7',
	billInk: '#15803D',
	billEdge: '#22C55E',
	coin: '#EADFCB',
	coinRim: '#C9B48E',
	coinInk: '#6B5634'
};

const MAX_DELTA_SECONDS = 1 / 30;
const FADE_FRACTION = 0.35;
const MONEY_DIE_BELOW_PX = 60;
const MAX_PIXEL_RATIO = 2;
const CONTAINED_BILLS = 22;
const CONTAINED_COINS = 12;
const SPRITE_SCALE = 3;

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

type MoneyKind = 'bill' | 'coin';

interface MoneyParticle extends ParticleBase {
	kind: MoneyKind;
	rotation: number;
	baseRotation: number;
	rock: number;
	rockRate: number;
	sway: number;
	swayRate: number;
	phase: number;
	flip: number;
	flipSpeed: number;
}

type Particle = ConfettiParticle | SparkParticle | RocketParticle | MoneyParticle;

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

function isMoney(particle: Particle): particle is MoneyParticle {
	return particle.kind === 'bill' || particle.kind === 'coin';
}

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

const BILL_W = 56;
const BILL_H = 28;
const COIN = 22;
const sprites: Partial<Record<MoneyKind, HTMLCanvasElement>> = {};

function drawBillSprite(g: CanvasRenderingContext2D, w: number, h: number): void {
	g.fillStyle = MONEY.bill;
	g.beginPath();
	g.roundRect(0, 0, w, h, 3);
	g.fill();
	g.strokeStyle = MONEY.billEdge;
	g.lineWidth = 1;
	g.beginPath();
	g.roundRect(0.5, 0.5, w - 1, h - 1, 3);
	g.stroke();
	g.strokeStyle = MONEY.billInk;
	g.lineWidth = 0.8;
	g.beginPath();
	g.roundRect(3, 3, w - 6, h - 6, 2);
	g.stroke();
	g.beginPath();
	g.arc(w / 2, h / 2, 7.5, 0, Math.PI * 2);
	g.stroke();
	g.fillStyle = MONEY.billInk;
	const corners: Point[] = [
		{ x: 7, y: 7 },
		{ x: w - 7, y: 7 },
		{ x: 7, y: h - 7 },
		{ x: w - 7, y: h - 7 }
	];
	for (const { x, y } of corners) {
		g.beginPath();
		g.arc(x, y, 2, 0, Math.PI * 2);
		g.fill();
	}
	g.font = "400 13px 'Newsreader', Georgia, serif";
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.fillText('$', w / 2, h / 2 + 0.5);
}

function drawCoinSprite(g: CanvasRenderingContext2D, w: number, h: number): void {
	g.fillStyle = MONEY.coinRim;
	g.beginPath();
	g.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
	g.fill();
	g.fillStyle = MONEY.coin;
	g.beginPath();
	g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
	g.fill();
	g.fillStyle = MONEY.coinInk;
	g.font = "400 13px 'Newsreader', Georgia, serif";
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.fillText('$', w / 2, h / 2 + 0.5);
}

function sprite(kind: MoneyKind): HTMLCanvasElement {
	const cached = sprites[kind];
	if (cached) return cached;
	const w = kind === 'bill' ? BILL_W : COIN;
	const h = kind === 'bill' ? BILL_H : COIN;
	const c = document.createElement('canvas');
	c.width = w * SPRITE_SCALE;
	c.height = h * SPRITE_SCALE;
	const g = c.getContext('2d');
	if (!g) return c;
	g.scale(SPRITE_SCALE, SPRITE_SCALE);
	if (kind === 'bill') drawBillSprite(g, w, h);
	else drawCoinSprite(g, w, h);
	sprites[kind] = c;
	return c;
}

function drawMoney(c: CanvasRenderingContext2D, p: MoneyParticle): void {
	const img = sprite(p.kind);
	const w = p.kind === 'bill' ? BILL_W : COIN;
	const h = p.kind === 'bill' ? BILL_H : COIN;
	c.save();
	c.translate(p.x, p.y);
	c.rotate(p.rotation);
	const flip = Math.cos(p.flip);
	if (p.kind === 'bill') c.scale(1, Math.max(Math.abs(flip), 0.08) * Math.sign(flip || 1));
	else c.scale(Math.max(Math.abs(flip), 0.12), 1);
	c.drawImage(img, -w / 2, -h / 2, w, h);
	c.restore();
}

function updateMoney(p: MoneyParticle, dt: number): void {
	p.x += Math.sin(p.age * p.swayRate + p.phase) * p.sway * dt;
	p.rotation = p.baseRotation + Math.sin(p.age * p.rockRate + p.phase) * p.rock;
	p.flip += p.flipSpeed * dt;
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
		case 'bill':
		case 'coin':
			drawMoney(c, p);
			break;
	}
}

function updateParticle(p: Particle, dt: number): void {
	if (p.kind === 'confetti') updateConfetti(p, dt);
	else if (p.kind === 'bill' || p.kind === 'coin') updateMoney(p, dt);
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
		const fell = isMoney(p) && p.y > height + MONEY_DIE_BELOW_PX;
		if (p.age >= p.life || fell) {
			if (p.kind === 'rocket') explode(p);
			continue;
		}
		advance(p, dt);
		const remaining = 1 - p.age / p.life;
		const alpha = isMoney(p) ? 1 : Math.min(1, remaining / FADE_FRACTION);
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

function moneyBatch(
	areaWidth: number,
	areaHeight: number,
	bills: number,
	coins: number
): MoneyParticle[] {
	return Array.from({ length: bills + coins }, (_, i) => {
		const kind: MoneyKind = i < bills ? 'bill' : 'coin';
		const lane = ((i * 0.618) % 1) * areaWidth;
		return {
			kind,
			x: lane + random(-20, 20),
			y: -40 - random(0, areaHeight * 0.9),
			vx: 0,
			vy: random(40, 120),
			age: 0,
			life: 30,
			color: '',
			drag: kind === 'bill' ? 1.1 : 0.8,
			gravity: kind === 'bill' ? 260 : 320,
			rotation: 0,
			baseRotation: random(-0.6, 0.6),
			rock: kind === 'bill' ? random(0.25, 0.5) : random(0.1, 0.2),
			rockRate: random(1.5, 2.6),
			sway: kind === 'bill' ? random(40, 90) : random(15, 35),
			swayRate: random(1.2, 2.2),
			phase: random(0, Math.PI * 2),
			flip: random(0, Math.PI * 2),
			flipSpeed: kind === 'bill' ? random(2, 4.5) : random(5, 9)
		};
	});
}

export function moneyRain(options: MoneyRainOptions = {}): Promise<void> {
	if (prefersReducedMotion()) return Promise.resolve();
	const { bills = 34, coins = 16 } = options;
	ensureCanvas();
	spawn(moneyBatch(width, height, bills, coins));
	return finished();
}

export function moneyRainInside(host: HTMLElement, onEnd: () => void): () => void {
	const layer = document.createElement('canvas');
	const g = prefersReducedMotion() ? null : layer.getContext('2d');
	if (!g) {
		onEnd();
		return () => undefined;
	}
	const areaWidth = host.clientWidth;
	const areaHeight = host.clientHeight;
	const dpr = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
	layer.width = Math.round(areaWidth * dpr);
	layer.height = Math.round(areaHeight * dpr);
	g.setTransform(dpr, 0, 0, dpr, 0, 0);
	layer.setAttribute('aria-hidden', 'true');
	Object.assign(layer.style, {
		position: 'absolute',
		top: '0',
		left: '0',
		width: `${areaWidth}px`,
		height: `${areaHeight}px`,
		pointerEvents: 'none',
		zIndex: '1'
	});
	host.appendChild(layer);

	let falling = moneyBatch(areaWidth, areaHeight, CONTAINED_BILLS, CONTAINED_COINS);
	let request = 0;
	let previous = performance.now();
	const stop = (): void => {
		cancelAnimationFrame(request);
		layer.remove();
	};
	const step = (now: number): void => {
		const dt = Math.min((now - previous) / 1000, MAX_DELTA_SECONDS);
		previous = now;
		g.clearRect(0, 0, areaWidth, areaHeight);
		falling = falling.filter((p) => p.y <= areaHeight + MONEY_DIE_BELOW_PX);
		for (const p of falling) {
			p.age += dt;
			advance(p, dt);
			drawMoney(g, p);
		}
		if (falling.length > 0) {
			request = requestAnimationFrame(step);
			return;
		}
		stop();
		onEnd();
	};
	request = requestAnimationFrame(step);
	return stop;
}
