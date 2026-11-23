// BetterGuests celebrations: confetti and fireworks on a shared full-screen canvas.
// Framework-free, so any Svelte page can call it.
//
//   import { confetti, fireworks } from './celebrate.js';
//   confetti();                       // booking confirmed
//   confetti({ origin: buttonEl });   // burst from an element
//   moneyRain();                      // guest finished every task and earned money back
//   fireworks();                      // big moments
//
// Rules: only in response to something the guest just did, never on page load.
// Skipped entirely when the device asks for reduced motion.

// From the design system: orange 600, sand, sand ink, espresso, clear-grey. Never green: green means
// verified or savings, so it's kept for the money rain only.
export const CONFETTI_PALETTE = ['#EA580C', '#EADFCB', '#6B5634', '#1F1B16', '#D9D1C4'];
/** @deprecated use CONFETTI_PALETTE */
export const CELEBRATION_PALETTE = CONFETTI_PALETTE;
// Cash back is a member saving, so money uses the system's savings greens. Coins are sand.
const MONEY = { bill: '#DCFCE7', billInk: '#15803D', billEdge: '#22C55E', coin: '#EADFCB', coinRim: '#C9B48E', coinInk: '#6B5634' };

const MAX_DELTA = 1 / 30; // seconds; stops a huge jump after a background tab resumes

/** @typedef {{x: number, y: number, vx: number, vy: number, age: number, life: number, color: string, draw: (ctx: CanvasRenderingContext2D, p: any, alpha: number) => void, update?: (p: any, dt: number) => void, drag: number, gravity: number, [key: string]: any}} Particle */

/** @type {Particle[]} */
let particles = [];
/** @type {HTMLCanvasElement | null} */
let canvas = null;
/** @type {CanvasRenderingContext2D | null} */
let ctx = null;
let width = 0;
let height = 0;
let frame = 0;
let last = 0;
/** @type {Array<() => void>} */
let waiting = [];
/** @type {ReturnType<typeof setTimeout>[]} */
let timers = [];

export function prefersReducedMotion() {
	return typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const random = (/** @type {number} */ min, /** @type {number} */ max) => min + Math.random() * (max - min);
const pick = (/** @type {string[]} */ list) => list[Math.floor(Math.random() * list.length)];

function resize() {
	if (!canvas || !ctx) return;
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	width = window.innerWidth;
	height = window.innerHeight;
	canvas.width = Math.round(width * dpr);
	canvas.height = Math.round(height * dpr);
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function ensureCanvas() {
	if (canvas) return;
	canvas = document.createElement('canvas');
	canvas.setAttribute('aria-hidden', 'true');
	Object.assign(canvas.style, {
		position: 'fixed',
		inset: '0',
		width: '100vw',
		height: '100vh',
		pointerEvents: 'none',
		zIndex: '2147483000'
	});
	document.body.appendChild(canvas);
	ctx = canvas.getContext('2d');
	resize();
	window.addEventListener('resize', resize);
}

function teardown() {
	cancelAnimationFrame(frame);
	frame = 0;
	window.removeEventListener('resize', resize);
	canvas?.remove();
	canvas = null;
	ctx = null;
	particles = [];
	const done = waiting;
	waiting = [];
	done.forEach((resolve) => resolve());
}

/** @param {number} now */
function tick(now) {
	if (!ctx) return;
	const dt = Math.min((now - last) / 1000, MAX_DELTA);
	last = now;
	ctx.clearRect(0, 0, width, height);

	// Work on a snapshot; anything spawned this frame (a rocket bursting) lands in the fresh array.
	const current = particles;
	particles = [];
	const alive = [];
	for (const p of current) {
		p.age += dt;
		if (p.age >= p.life || (p.dieBelow != null && p.y > height + p.dieBelow)) {
			p.onDeath?.(p);
			continue;
		}
		p.vx *= 1 - p.drag * dt;
		p.vy *= 1 - p.drag * dt;
		p.vy += p.gravity * dt;
		p.px = p.x;
		p.py = p.y;
		p.x += p.vx * dt;
		p.y += p.vy * dt;
		p.update?.(p, dt);
		const remaining = 1 - p.age / p.life;
		// Fade out over the last 35% of life (falling money just drops off the bottom instead).
		const alpha = p.noFade ? 1 : Math.min(1, remaining / 0.35);
		p.draw(ctx, p, alpha);
		alive.push(p);
	}
	particles = alive.concat(particles);

	if (particles.length === 0 && timers.length === 0) teardown();
	else frame = requestAnimationFrame(tick);
}

/** @param {Particle[]} batch */
function spawn(batch) {
	ensureCanvas();
	particles.push(...batch);
	if (!frame) {
		last = performance.now();
		frame = requestAnimationFrame(tick);
	}
}

function finished() {
	return new Promise((resolve) => waiting.push(() => resolve(undefined)));
}

// ---------------------------------------------------------------------------
// Confetti

/** @type {Particle['draw']} */
function drawConfetti(c, p, alpha) {
	c.save();
	c.globalAlpha = alpha;
	c.translate(p.x, p.y);
	c.rotate(p.rotation);
	// Flip around one axis to fake a paper piece tumbling in 3D.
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

/** @param {any} p @param {number} dt */
function updateConfetti(p, dt) {
	p.rotation += p.spin * dt;
	p.flip += p.flipSpeed * dt;
	p.x += Math.sin(p.age * p.swayRate) * p.sway * dt; // flutter while falling
}

/**
 * @param {number} x
 * @param {number} y
 * @param {number} count
 * @param {number} baseAngle degrees, 0 = right, -90 = up
 * @param {number} spread degrees, total cone width
 * @param {number} power px/s
 * @param {string[]} palette
 */
function confettiBatch(x, y, count, baseAngle, spread, power, palette) {
	/** @type {Particle[]} */
	const batch = [];
	for (let i = 0; i < count; i++) {
		// Even spread across the cone, then jitter, so pieces never clump on one side.
		const t = count === 1 ? 0.5 : i / (count - 1);
		const angle = baseAngle - spread / 2 + spread * t + random(-spread / count, spread / count);
		const rad = (angle * Math.PI) / 180;
		const speed = power * random(0.55, 1);
		const round = i % 5 === 0;
		batch.push({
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
			swayRate: random(3, 6),
			draw: drawConfetti,
			update: updateConfetti
		});
	}
	return batch;
}

/**
 * Burst of confetti. With no origin, two cannons fire in from the bottom corners.
 * @param {{ origin?: Element | { x: number, y: number }, count?: number, palette?: string[] }} [options]
 * @returns {Promise<void>} resolves when the last piece is gone (immediately under reduced motion)
 */
export function confetti(options = {}) {
	if (prefersReducedMotion()) return Promise.resolve();
	const { origin, count = 140, palette = CONFETTI_PALETTE } = options;
	ensureCanvas();
	const power = Math.max(900, height * 1.5);

	if (origin) {
		let x, y;
		if (origin instanceof Element) {
			const r = origin.getBoundingClientRect();
			x = r.left + r.width / 2;
			y = r.top + r.height / 2;
		} else {
			({ x, y } = origin);
		}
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

// ---------------------------------------------------------------------------
// Fireworks

/** @type {Particle['draw']} */
function drawStreak(c, p, alpha) {
	// A rounded line from last frame's position: fast sparks read as streaks, slow ones as dots.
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

/** @type {Particle['draw']} */
function drawRocket(c, p) {
	c.globalAlpha = 1;
	c.strokeStyle = p.color;
	c.lineWidth = 3;
	c.lineCap = 'round';
	c.beginPath();
	c.moveTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
	c.lineTo(p.x, p.y);
	c.stroke();
}

/** @param {any} rocket @param {string[]} palette */
function explode(rocket, palette) {
	const count = Math.round(random(56, 76));
	const colors = [pick(palette), pick(palette)];
	const power = random(260, 380);
	/** @type {Particle[]} */
	const sparks = [];
	for (let i = 0; i < count; i++) {
		const angle = (Math.PI * 2 * i) / count + random(-0.08, 0.08);
		// Alternate rings so the shell has depth instead of one flat circle.
		const speed = power * (i % 2 ? random(0.55, 0.75) : random(0.85, 1));
		sparks.push({
			x: rocket.x,
			y: rocket.y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed,
			age: 0,
			life: random(1.1, 1.7),
			color: colors[i % 2],
			drag: 2.4,
			gravity: 160,
			size: i % 3 === 0 ? 3 : 2,
			draw: drawStreak
		});
	}
	spawn(sparks);
}

/**
 * Fireworks show: shells launch from the bottom and burst near the top.
 * @param {{ shells?: number, palette?: string[] }} [options]
 * @returns {Promise<void>} resolves when the show is over (immediately under reduced motion)
 */
export function fireworks(options = {}) {
	if (prefersReducedMotion()) return Promise.resolve();
	const { shells = 6, palette = ['#EA580C', '#6B5634', '#1F1B16', '#EADFCB'] } = options;
	ensureCanvas();

	for (let i = 0; i < shells; i++) {
		const delay = i === 0 ? 0 : i * 380 + random(-120, 120);
		const timer = setTimeout(() => {
			timers = timers.filter((t) => t !== timer);
			if (!canvas) ensureCanvas();
			// Spread launches across the width, evenly, with jitter.
			const x = width * (0.15 + (0.7 * ((i * 0.618) % 1))) + random(-30, 30);
			const peak = height * random(0.18, 0.38);
			// v² = 2·g·h, so the rocket slows to a stop near `peak`.
			const gravity = 900;
			const vy = -Math.sqrt(2 * gravity * (height - peak));
			spawn([
				{
					x,
					y: height + 10,
					vx: random(-40, 40),
					vy,
					age: 0,
					life: Math.abs(vy) / gravity, // explode at the top of the arc
					color: '#EA580C',
					drag: 0,
					gravity,
					draw: drawRocket,
					onDeath: (/** @type {any} */ p) => explode(p, palette)
				}
			]);
		}, delay);
		timers.push(timer);
	}
	return finished();
}

// ---------------------------------------------------------------------------
// Money rain

const BILL_W = 56;
const BILL_H = 28;
const COIN = 22;
/** @type {Record<string, HTMLCanvasElement>} */
const sprites = {};

/**
 * Draw each money sprite once, then stamp it with drawImage every frame.
 * @param {'bill' | 'coin'} kind
 */
function sprite(kind) {
	if (sprites[kind]) return sprites[kind];
	const scale = 3; // crisp on hi-DPI screens
	const w = kind === 'bill' ? BILL_W : COIN;
	const h = kind === 'bill' ? BILL_H : COIN;
	const c = document.createElement('canvas');
	c.width = w * scale;
	c.height = h * scale;
	const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
	g.scale(scale, scale);

	if (kind === 'bill') {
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
		for (const [x, y] of [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]]) {
			g.beginPath();
			g.arc(x, y, 2, 0, Math.PI * 2);
			g.fill();
		}
		g.font = "400 13px 'Newsreader', Georgia, serif";
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText('$', w / 2, h / 2 + 0.5);
	} else {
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
	sprites[kind] = c;
	return c;
}

/** @type {Particle['draw']} */
function drawMoney(c, p) {
	const img = sprite(p.kind);
	const w = p.kind === 'bill' ? BILL_W : COIN;
	const h = p.kind === 'bill' ? BILL_H : COIN;
	c.save();
	c.translate(p.x, p.y);
	c.rotate(p.rotation);
	// Bills tumble end over end; coins spin on edge.
	const flip = Math.cos(p.flip);
	if (p.kind === 'bill') c.scale(1, Math.max(Math.abs(flip), 0.08) * Math.sign(flip || 1));
	else c.scale(Math.max(Math.abs(flip), 0.12), 1);
	c.drawImage(img, -w / 2, -h / 2, w, h);
	c.restore();
}

/** @param {any} p @param {number} dt */
function updateMoney(p, dt) {
	// Paper drifts side to side and rocks as it falls.
	p.x += Math.sin(p.age * p.swayRate + p.phase) * p.sway * dt;
	p.rotation = p.baseRotation + Math.sin(p.age * p.rockRate + p.phase) * p.rock;
	p.flip += p.flipSpeed * dt;
}

/**
 * Floating money falls from the top of the screen: bills that tumble and coins that spin.
 * Use when a guest earns money back.
 * @param {{ bills?: number, coins?: number }} [options]
 * @returns {Promise<void>} resolves when the last piece has fallen off screen (immediately under reduced motion)
 */
export function moneyRain(options = {}) {
	if (prefersReducedMotion()) return Promise.resolve();
	const { bills = 34, coins = 16 } = options;
	ensureCanvas();
	const total = bills + coins;
	/** @type {Particle[]} */
	const batch = [];
	for (let i = 0; i < total; i++) {
		const kind = i < bills ? 'bill' : 'coin';
		// Even spread across the width with jitter, and staggered heights so it keeps arriving.
		const lane = ((i * 0.618) % 1) * width;
		batch.push({
			kind,
			x: lane + random(-20, 20),
			y: -40 - random(0, height * 0.9),
			vx: 0,
			vy: random(40, 120),
			age: 0,
			life: 30,
			dieBelow: 60,
			noFade: true,
			color: '',
			// Heavy drag means a low terminal speed: money floats, it doesn't drop.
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
			flipSpeed: kind === 'bill' ? random(2, 4.5) : random(5, 9),
			draw: drawMoney,
			update: updateMoney
		});
	}
	spawn(batch);
	return finished();
}
