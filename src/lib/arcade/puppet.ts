import { LOOKS, shadowed, type Look, type Picture } from './art.ts';
import { MOVES, type Fighter, type MoveName } from './rules.ts';

/**
 * Draws a fighter from jointed pixel parts, each with its own dark outline, so every move
 * animates without a sprite sheet to download.
 */

export const SIZE = 112;
export const ORIGIN_X = 56;
export const ORIGIN_Y = 78;
const OUTLINE = 0xff26121c;

/** Hips, lean, front foot, back foot, front hand, back hand, weapon angle. Facing right. */
type Pose = readonly [
	hipX: number,
	hipY: number,
	lean: number,
	footFX: number,
	footFY: number,
	footBX: number,
	footBY: number,
	handFX: number,
	handFY: number,
	handBX: number,
	handBY: number,
	weapon: number
];

const IDLE: Pose = [0, -11, 1, 5, 0, -5, 0, 9, 6, 4, 9, 0];
const CROUCH: Pose = [0, -8, 2, 6, 0, -6, 0, 9, -2, 8, 2, 0];
const LEAP: Pose = [0, -13, 2, 5, -6, -5, -1, 7, -6, -7, -3, 0];
const FALL: Pose = [0, -13, 0, 6, -2, -5, -4, 8, -6, -8, -6, 0];
const HURT: Pose = [-2, -11, -5, 8, -3, -2, 0, 8, -4, -8, -5, 0];
const HANG: Pose = [0, -10, 1, 2, 1, -3, 0, 7, -9, 5, -9, 0];
const CHEER: Pose = [0, -12, 0, 5, 0, -5, 0, 14, -6, -12, -6, 0];

const SWINGS: Readonly<Record<MoveName, readonly [Pose, Pose]>> = {
	jab: [
		[-1, -11, -1, 6, 0, -6, 0, 2, 4, 5, 1, 0],
		[3, -11, 5, 9, 0, -7, 0, 12, 0, -5, 4, 0]
	],
	jab2: [
		[-1, -11, 0, 6, 0, -6, 0, 3, 2, 2, 3, 0],
		[3, -11, 5, 9, 0, -7, 0, 4, 3, 12, -1, 0]
	],
	jab3: [
		[-3, -9, -4, 6, 0, -7, 0, -6, 2, -8, 0, 0],
		[6, -11, 7, 12, -4, -8, 0, 13, -4, 8, -2, -20]
	],
	twirl: [
		[0, -13, 0, 4, -3, -4, -3, 12, -2, -12, -2, 0],
		[0, -13, 0, 3, -2, -3, -2, 14, -3, -14, -3, 0]
	],
	fling: [
		[0, -10, 0, 6, 0, -6, 0, 6, 2, -6, 2, 0],
		[0, -14, 0, 7, -3, -7, -3, 14, -9, -14, -9, -45]
	],
	gulp: [
		[-3, -10, -4, 6, 0, -7, 0, -6, 4, -8, 4, 0],
		[1, -10, 4, 8, 0, -8, 0, 12, 4, 11, -5, 0]
	],
	spit: [
		[-3, -10, -5, 6, 0, -6, 0, -4, 3, -8, 2, 0],
		[4, -11, 6, 9, 0, -7, 0, -3, 4, -7, 3, 0]
	],
	side: [
		[-3, -10, -4, 5, 0, -8, 0, -8, -5, -5, -3, -140],
		[5, -10, 6, 11, 0, -8, 0, 10, 3, 8, 4, 0]
	],
	up: [
		[0, -8, 2, 6, 0, -6, 0, 8, 6, 4, 6, 40],
		[1, -13, 1, 4, 0, -4, -1, 4, -9, -6, 4, -88]
	],
	air: [
		[0, -13, 2, 3, -6, -4, -5, 5, 2, 3, 4, 0],
		[0, -13, -6, 14, -13, -4, -6, 5, -6, -8, 0, 0]
	],
	pound: [
		[0, -15, 1, 5, -8, -2, -8, 6, -4, -6, -4, 0],
		[0, -13, 0, 3, 3, -2, 3, 7, -9, -7, -9, 0]
	],
	quake: [
		[0, -15, 1, 5, -8, -2, -8, 6, -4, -6, -4, 0],
		[0, -13, 0, 3, 3, -2, 3, 7, -9, -7, -9, 0]
	],
	shot: [
		[-2, -11, -3, 6, 0, -6, 0, -8, -6, 6, 1, 0],
		[3, -11, 5, 8, 0, -7, 0, 12, -2, -5, 3, 0]
	],
	rise: [
		[0, -10, 2, 5, 0, -5, 0, 6, 4, -4, 4, -40],
		[0, -14, 1, 2, 1, -3, 0, 4, -9, -5, -9, -80]
	]
};

const ARMED: ReadonlySet<MoveName> = new Set<MoveName>([
	'side',
	'up',
	'rise',
	'jab3',
	'twirl',
	'fling'
]);

function mix(a: Pose, b: Pose, t: number): Pose {
	return a.map((value, i) => value + ((b[i] ?? 0) - value) * t) as unknown as Pose;
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

function poseFor(f: Fighter, tick: number, cheering: boolean): Pose {
	if (cheering && f.grounded) {
		const hop = Math.abs(Math.sin(tick / 7)) * 4;
		return mix(CHEER, [0, -12 - hop, 0, 5, -hop, -5, -hop, 14, -8, -12, -8, 0], 1);
	}
	if (f.ledge > 0) return HANG;
	if (f.move) {
		const [wind, hit] = SWINGS[f.move];
		const { from, to, total } = MOVES[f.move];
		if (f.moveTick < from) return mix(wind, hit, clamp01((f.moveTick - from + 3) / 3));
		return mix(hit, IDLE, clamp01((f.moveTick - to - 4) / (total - to)));
	}
	if (f.stun > 0) return HURT;
	if (f.guarding) return CROUCH;
	if (!f.grounded) return f.vy < 0 ? LEAP : FALL;
	if (Math.abs(f.vx) > 0.5) {
		const a = (Math.floor(f.x * f.face * 0.5) / 4) * 1.5;
		const step = (angle: number) =>
			[Math.cos(angle) * 9, Math.min(0, Math.sin(angle) * 7)] as const;
		const [fx, fy] = step(a);
		const [bx, by] = step(a + Math.PI);
		const bob = -11 - Math.abs(Math.sin(a)) * 1.6;
		return [1, bob, 4, fx, fy, bx, by, -fx * 0.8 + 3, 3, fx * 0.8, 3, 0];
	}
	const breathe = Math.floor(tick / 16) % 3 === 1 ? 1 : 0;
	return [0, -11 + breathe, 1, 5, 0, -5, 0, 9, 6 + breathe, 4, 9, 0];
}

const inks = new Map<string, number>();

function ink(color: string, shadow: boolean): number {
	const key = shadow ? shadowed(color) : color;
	let value = inks.get(key);
	if (value === undefined) {
		const rgb = Number.parseInt(key.slice(1), 16);
		// Canvas memory is ABGR on every device browsers run on.
		value = (0xff000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >> 16)) >>> 0;
		inks.set(key, value);
	}
	return value;
}

const body = new Uint32Array(SIZE * SIZE);
const part = new Uint32Array(SIZE * SIZE);

function dot(x: number, y: number, color: number): void {
	const px = Math.round(x) + ORIGIN_X;
	const py = Math.round(y) + ORIGIN_Y;
	if (px > 0 && py > 0 && px < SIZE - 1 && py < SIZE - 1) part[py * SIZE + px] = color;
}

function disc(x: number, y: number, r: number, color: number): void {
	for (let dy = -Math.ceil(r); dy <= r; dy++) {
		for (let dx = -Math.ceil(r); dx <= r; dx++) {
			if (dx * dx + dy * dy <= r * r) dot(x + dx, y + dy, color);
		}
	}
}

function line(x0: number, y0: number, x1: number, y1: number, r: number, color: number): void {
	const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
	for (let i = 0; i <= steps; i++) {
		disc(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, r, color);
	}
}

/** Moves the finished part onto the body and draws an outline around it. */
function stick(): void {
	for (let i = SIZE; i < part.length - SIZE; i++) {
		if (part[i]) continue;
		if (part[i - 1] || part[i + 1] || part[i - SIZE] || part[i + SIZE]) body[i] = OUTLINE;
	}
	for (let i = 0; i < part.length; i++) {
		const color = part[i];
		if (color) body[i] = color;
	}
	part.fill(0);
}

function limb(
	x0: number,
	y0: number,
	x1: number,
	y1: number,
	bend: number,
	r: number,
	colors: readonly [main: number, end: number]
): void {
	// The joint sits to one side of the middle, so short reaches bend more.
	const reach = Math.hypot(x1 - x0, y1 - y0) || 1;
	const out = Math.sqrt(Math.max(0, 42 - (reach * reach) / 4)) * bend * 0.6;
	const jx = (x0 + x1) / 2 + ((y1 - y0) / reach) * out;
	const jy = (y0 + y1) / 2 - ((x1 - x0) / reach) * out;
	line(x0, y0, jx, jy, r, colors[0]);
	line(jx, jy, x1, y1, r, colors[0]);
	disc(x1, y1, r + 0.4, colors[1]);
}

function picture(
	art: Picture,
	x: number,
	y: number,
	degrees: number,
	shadow: boolean,
	scale = 1
): void {
	const angle = (degrees * Math.PI) / 180;
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	const tall = art.rows.length;
	const wide = art.rows[0]?.length ?? 0;
	const span = Math.ceil(wide * scale) + 2;
	// Held at the middle of its left edge.
	for (let dy = -span; dy <= span; dy++) {
		for (let dx = -span; dx <= span; dx++) {
			const u = Math.round((dx * cos + dy * sin) / scale);
			const v = Math.round((-dx * sin + dy * cos) / scale + (tall - 1) / 2);
			const color = art.colors[art.rows[v]?.[u] ?? '.'];
			if (color) dot(x + dx, y + dy, ink(color, shadow));
		}
	}
}

/** Heads are centred, so wide antlers stick out evenly. */
function headLeft(look: Look): number {
	return 2 - Math.floor((look.head.rows[0]?.length ?? 0) / 2);
}

function drawTail(look: Look, x: number, y: number, sway: number, shadow: boolean): void {
	const fur = ink(look.fur, shadow);
	const shade = ink(look.shade, shadow);
	if (look.tail === 'otter') {
		for (let i = 0; i <= 14; i++) {
			const ty = y + 2 + i * 0.55 - (i * i * sway) / 60;
			disc(x - 3 - i, ty, 3.4 - i * 0.16, i > 8 ? shade : fur);
		}
	} else if (look.tail === 'paddle') {
		for (let i = 0; i <= 12; i++) {
			disc(x - 5 - i, y + 3 - i * 0.2 * sway, i < 3 ? 2 : 3.2, (i + 1) % 3 === 0 ? fur : shade);
		}
	} else if (look.tail === 'rings') {
		for (let i = 0; i <= 13; i++) {
			const color = Math.floor(i / 3) % 2 === 0 ? fur : ink('#26213a', shadow);
			disc(x - 4 - i * 0.8, y + 1 - i * (0.5 + sway * 0.25), 3.1, color);
		}
	} else if (look.tail === 'nub') {
		disc(x - 7, y - 1, 2.6, fur);
	} else if (look.tail === 'plume') {
		line(x - 3, y - 4, x - 10, y - 6 - sway, 2.6, fur);
		line(x - 3, y - 1, x - 11, y - 1 - sway, 2.2, shade);
	}
	stick();
}

function drawBody(
	look: Look,
	hx: number,
	hy: number,
	sx: number,
	sy: number,
	shadow: boolean
): void {
	const { girth } = look;
	line(hx, hy - 2, sx, sy + 2, girth, ink(look.shade, shadow));
	line(hx + 1, hy - 2, sx + 1, sy + 1, girth - 1.2, ink(look.fur, shadow));
	line(hx + 3, hy - 1, sx + 3, sy + 2, girth - 3, ink(look.bellyShade, shadow));
	line(hx + 3.4, hy - 2, sx + 3.4, sy + 2, girth - 3.6, ink(look.belly, shadow));
}

/** The mascot's shape: wide hips, a long neck, and a cream stripe from chin to belly. */
function drawOtterBody(
	look: Look,
	hx: number,
	hy: number,
	sx: number,
	sy: number,
	shadow: boolean
): void {
	const layers = [
		[0, 0, look.shade],
		[1, 1, look.fur],
		[1.5, 3.2, look.bellyShade],
		[2, 3.6, look.belly]
	] as const;
	for (const [shift, inset, color] of layers) {
		for (let i = 0; i <= 18; i++) {
			const up = i / 18;
			const r = look.girth - inset - Math.min(1, up * 1.5) * (inset > 2 ? 1.2 : 2.6);
			disc(hx + shift + (sx - hx) * up, hy - 2 + (sy - 4 - hy) * up, r, ink(color, shadow));
		}
	}
}

/** Drawn straight onto the body so they stay one pixel thin. */
function whiskers(x: number, y: number): void {
	for (const side of [-1, 1]) {
		for (let i = 8; i <= 12; i++) {
			for (const slope of [-0.25, 0.3]) {
				const px = Math.round(x + side * i + (side < 0 ? 1 : 0)) + ORIGIN_X;
				const py = Math.round(y + slope * (i - 4)) + ORIGIN_Y;
				body[py * SIZE + px] = OUTLINE;
			}
		}
	}
}

/** Paints one fighter into the SIZE × SIZE buffer behind the given image. */
export function drawPuppet(
	into: Uint32Array,
	f: Fighter,
	tick: number,
	options: { shadow: boolean; cheering: boolean; flash: boolean }
): void {
	const look = LOOKS[f.id];
	const { shadow } = options;
	const [hx, hy, lean, ffx, ffy, fbx, fby, hfx, hfy, hbx, hby, weapon] = poseFor(
		f,
		tick,
		options.cheering
	);
	body.fill(0);

	const fur = ink(look.fur, shadow);
	const shade = ink(look.shade, shadow);
	const paw = ink(look.paw, shadow);
	const legs = look.tail === 'plume' ? paw : fur;
	const shoulderX = hx + lean;
	const shoulderY = hy - 11;
	const sway = Math.sin(tick / 12) + (f.grounded ? 0 : 1);

	drawTail(look, hx, hy, sway, shadow);
	limb(shoulderX - 2, shoulderY + 2, shoulderX + hbx, shoulderY + hby, 1, look.limb, [shade, paw]);
	stick();
	limb(hx - 2, hy, fbx, fby - 2, -1, look.limb, [look.tail === 'plume' ? paw : shade, paw]);
	line(fbx, fby - 1, fbx + 3, fby - 1, 1, paw);
	stick();

	if (f.id === 'otter') drawOtterBody(look, hx, hy, shoulderX, shoulderY, shadow);
	else drawBody(look, hx, hy, shoulderX, shoulderY, shadow);
	stick();

	limb(hx + 2, hy, ffx, ffy - 2, -1, look.limb + 0.2, [legs, paw]);
	line(ffx, ffy - 1, ffx + 4, ffy - 1, 1, paw);
	stick();

	// Raised arms go behind the head so they never hide the face.
	const raised = hfy < -2;
	const drawArm = () => {
		const handX = shoulderX + hfx;
		const handY = shoulderY + hfy;
		if (f.move !== null && ARMED.has(f.move)) {
			if (f.id === 'otter') {
				// The house is always upright: behind, in front or overhead.
				const overhead = weapon < -60 && weapon > -100;
				const x = overhead ? handX - 15 : weapon < -100 ? handX - 28 : handX;
				picture(look.weapon, x, overhead ? handY - 22 : handY - 3, 0, shadow, 1.5);
			} else picture(look.weapon, handX, handY, weapon, shadow);
			stick();
		}
		limb(shoulderX + (raised ? 4 : 1), shoulderY + 3, handX, handY, 1, look.limb, [fur, paw]);
		stick();
	};
	if (raised) drawArm();

	if (look.tail === 'plume') {
		line(shoulderX + 2, shoulderY, shoulderX + 1, shoulderY - look.neck - 3, 2.2, fur);
		stick();
	}
	const tall = look.head.rows.length;
	picture(
		look.head,
		shoulderX + headLeft(look),
		shoulderY - look.neck - tall / 2 + 1,
		f.stun > 0 ? -12 : 0,
		shadow
	);
	stick();
	if (f.id === 'otter') whiskers(shoulderX + 1, shoulderY - look.neck - 4);

	if (!raised) drawArm();

	if (options.flash) {
		for (let i = 0; i < body.length; i++) if (body[i]) body[i] = 0xffffffff;
	}
	into.set(body);
}

export function pictureCanvas(art: Picture, shadow = false): HTMLCanvasElement {
	const tall = art.rows.length;
	const wide = art.rows[0]?.length ?? 0;
	const canvas = document.createElement('canvas');
	canvas.width = wide + 2;
	canvas.height = tall + 2;
	const ctx = canvas.getContext('2d');
	if (!ctx) return canvas;
	const cell = (x: number, y: number) => art.colors[art.rows[y]?.[x] ?? '.'];
	for (let y = -1; y <= tall; y++) {
		for (let x = -1; x <= wide; x++) {
			const color = cell(x, y);
			const edge = cell(x - 1, y) ?? cell(x + 1, y) ?? cell(x, y - 1) ?? cell(x, y + 1);
			if (color) ctx.fillStyle = shadow ? shadowed(color) : color;
			else if (edge) ctx.fillStyle = '#1c1226';
			else continue;
			ctx.fillRect(x + 1, y + 1, 1, 1);
		}
	}
	return canvas;
}
