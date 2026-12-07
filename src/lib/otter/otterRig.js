/* eslint-disable */
// @ts-nocheck
let c;
const ink = '#351710',
	fur = '#ff8026',
	cream = '#ffe8c7',
	paw = '#783e2c',
	sin = Math.sin,
	cos = Math.cos,
	pi = Math.PI;
const VIEW = { x: -210, y: 55, size: 400 };
function path(d, f, s = ink, w = 3) {
	let p = new Path2D(d);
	if (f) {
		c.fillStyle = f;
		c.fill(p);
	}
	if (s) {
		c.strokeStyle = s;
		c.lineWidth = w;
		c.stroke(p);
	}
}
function oval(x, y, a, b, f, s = null) {
	c.beginPath();
	c.ellipse(x, y, a, b, 0, 0, 7);
	c.fillStyle = f;
	c.fill();
	if (s) {
		c.lineWidth = 3;
		c.strokeStyle = s;
		c.stroke();
	}
}
function at([x, y], a, fn) {
	c.save();
	c.translate(x, y);
	c.rotate(a);
	fn();
	c.restore();
}
const plus = ([x, y], u, v) => [x + u, y + v],
	bone = (p, a, l) => plus(p, l * sin(a), l * cos(a));
function curve(t, ...k) {
	for (let i = 2; i < k.length; i += 2)
		if (t <= k[i]) {
			let u = Math.max(0, (t - k[i - 2]) / (k[i] - k[i - 2]));
			return k[i - 1] + (k[i + 1] - k[i - 1]) * u * u * (3 - 2 * u);
		}
	return k.at(-1);
}
const TAU = pi * 2,
	FLOOR = 426,
	lerp = (a, b, f) => a + (b - a) * f,
	clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => {
	let u = clamp((v - a) / (b - a));
	return u * u * (3 - 2 * u);
};
const between = (A, B, f) => [lerp(A[0], B[0], f), lerp(A[1], B[1], f)];

function spline(t, ...k) {
	const n = k.length / 2,
		X = (i) => k[i * 2],
		Y = (i) => k[i * 2 + 1],
		slope = (i) => (Y(i + 1) - Y(i)) / (X(i + 1) - X(i));
	if (t <= X(0)) return Y(0);
	if (t >= X(n - 1)) return Y(n - 1);
	let i = 0;
	while (t > X(i + 1)) i++;
	const tangent = (j) => {
		if (j === 0 || j === n - 1) return 0;
		let a = slope(j - 1),
			b = slope(j);
		return a * b <= 0 ? 0 : 2 / (1 / a + 1 / b);
	};
	let h = X(i + 1) - X(i),
		u = (t - X(i)) / h,
		u2 = u * u,
		u3 = u2 * u;
	return (
		(2 * u3 - 3 * u2 + 1) * Y(i) +
		(u3 - 2 * u2 + u) * h * tangent(i) +
		(-2 * u3 + 3 * u2) * Y(i + 1) +
		(u3 - u2) * h * tangent(i + 1)
	);
}

const pulse = (t, at, len) => {
	let u = (t - at) / len;
	return u > 0 && u < 1 ? sin(u * pi) : 0;
};
const blinkAt = (t, at) => spline(t, at, 0, at + 0.018, 1, at + 0.03, 1, at + 0.065, 0);

function basePose(t) {
	let q = t * TAU,
		b = sin(q);
	return {
		hip: [3 * b, 343 + 2 * b],
		chest: [0, 0],
		head: [0, 0],
		lean: 3 * b,
		rise: -3 * b,
		headX: 3 * sin(q - 0.4),
		headY: 3 * sin(q - 0.6),
		tilt: 0.03 * sin(q - 0.3),
		yaw: 0,
		pitch: 0,
		sx: 1,
		sy: 1,
		air: 0,
		spread: 0,
		tuck: 0,
		blink: 0,
		joy: 0,
		wide: 0,
		lid: 0,
		gaze: [0, 0],
		brow: [0, 0],
		browTilt: 0,
		mouth: 0,
		frown: 0,
		flat: 0,
		tongue: 1,
		arms: [null, null],
		shrugLift: [0, 0],
		tailLift: 0,
		tailSwish: 0,
		shake: 0,
		wink: 0,
		tongueOut: 0,
		slams: [],
		stride: [0, 0],
		lift: [0, 0]
	};
}

function restArm(s, t) {
	let q = t * TAU;
	return {
		wrist: [s * (24 + 3 * sin(q - 0.3 * s)), 93],
		bend: s * 13,
		angle: 0.12 + 0.06 * sin(q - 0.8 * s),
		front: false,
		world: false,
		hand: 'rest'
	};
}

function blendArm(a, b, f) {
	if (f <= 0) return a;
	return {
		wrist: between(a.wrist, b.wrist, f),
		bend: lerp(a.bend, b.bend, f),
		angle: lerp(a.angle, b.angle, f),
		front: f > 0.45 ? b.front : a.front,
		world: b.world,
		overHead: f > 0.45 ? b.overHead : a.overHead,
		hand: f > 0.4 ? b.hand : a.hand,
		reach: f
	};
}

function idle(P, t, K) {
	P.yaw = K(0, 0, 0.2, 0, 0.27, -0.5, 0.46, -0.5, 0.55, 0.45, 0.72, 0.45, 0.82, 0, 1, 0);
	P.gaze = [K(0, 0, 0.18, 0, 0.22, -1, 0.46, -1, 0.5, 1, 0.72, 1, 0.78, 0, 1, 0), 0];
	P.pitch = K(0, 0, 0.3, 0.06, 0.4, -0.08, 0.55, 0, 1, 0);
	P.tilt += P.yaw * 0.12;
	P.blink = Math.max(blinkAt(t, 0.19), blinkAt(t, 0.49), blinkAt(t, 0.86), blinkAt(t, 0.93));
	P.tailSwish = 22 * pulse(t, 0.6, 0.14) - 14 * pulse(t, 0.74, 0.12);
	P.sy = 1 + 0.012 * sin(t * TAU * 2);
	P.slams = [0.665];
}
function laugh(P, t, K) {
	let hold = K(0, 0, 0.05, 0, 0.15, 1, 0.74, 1, 0.9, 0, 1, 0);
	let back = K(
		0,
		0,
		0.05,
		0.12,
		0.1,
		0.1,
		0.18,
		1,
		0.23,
		0.9,
		0.3,
		-0.15,
		0.34,
		0,
		0.62,
		0,
		0.69,
		0.75,
		0.76,
		0.5,
		0.85,
		0,
		1,
		0
	);
	let over = K(
		0,
		0,
		0.22,
		0,
		0.31,
		1.12,
		0.35,
		1,
		0.42,
		0.98,
		0.465,
		0.42,
		0.51,
		1.12,
		0.55,
		1,
		0.58,
		1,
		0.66,
		0,
		1,
		0
	);
	let env = K(0, 0, 0.12, 0, 0.18, 1, 0.7, 1, 0.82, 0, 1, 0);
	let beat = sin(t * TAU * 13.5) * env,
		late = sin(t * TAU * 13.5 - 0.9) * env;
	let slap = pulse(t, 0.4, 0.055) + pulse(t, 0.5, 0.055);
	P.pitch = -0.45 * back + 1.12 * over + 0.1 * late * over - 0.07 * late * (1 - over);
	P.headY += -6 * back + 37 * over + 6 * late;
	P.headX += -5 * back + 3 * over * sin(t * TAU * 4.5);
	P.rise += -6 * back + 27 * over + 5 * beat;
	P.lean += -12 * back + 3 * over;
	P.hip[1] += 9 * over + 2 * beat;
	P.hip[0] += 4 * over * sin(t * TAU * 4.5);
	P.tilt += -0.12 * back + 0.09 * over * sin(t * TAU * 4.5) + 0.025 * late;
	P.yaw = 0.12 * sin(t * TAU * 2) * env;
	P.sy =
		1 +
		K(
			0,
			0,
			0.06,
			-0.045,
			0.17,
			0.035,
			0.24,
			0.01,
			0.31,
			-0.05,
			0.38,
			-0.015,
			0.66,
			0.025,
			0.78,
			-0.02,
			1,
			0
		) +
		0.014 * beat;
	P.joy = K(0, 0, 0.07, 0, 0.1, 1, 0.79, 1, 0.8, 0, 1, 0);
	P.mouth = clamp(
		K(0, 0, 0.08, 0, 0.17, 1.25, 0.6, 1, 0.69, 1.3, 0.76, 0.8, 0.86, 0, 1, 0) + 0.2 * beat
	);
	P.shrugLift = [hold * (9 + 8 * beat + 16 * over), hold * (9 + 8 * late + 16 * over)];
	let wipe = K(0, 0, 0.7, 0, 0.77, 1, 0.86, 1, 0.93, 0, 1, 0),
		rub = sin(t * TAU * 15) * pulse(t, 0.76, 0.11);
	[-1, 1].forEach((s, i) => {
		let belly = {
			wrist: [s * 17 - 4, 63 + s * 7 + 4 * (s < 0 ? beat : late)],
			bend: s * (30 + 8 * over),
			angle: -1.22 + 0.12 * late,
			front: true,
			hand: 'rest'
		};
		let arm = blendArm(restArm(s, t), belly, hold);
		if (s > 0) {
			arm = blendArm(
				arm,
				{
					wrist: [37 + 3 * rub, -83 - 6 * Math.abs(rub)],
					bend: 50,
					angle: -2.75,
					front: true,
					hand: 'open',
					overHead: true
				},
				wipe
			);
			let swingOut = sin(clamp(wipe) * pi);
			arm.wrist = [arm.wrist[0] + 24 * swingOut, arm.wrist[1]];
			if (slap > 0) {
				arm.wrist[1] += 28 * slap;
				arm.wrist[0] += 18 * slap;
			}
		}
		P.arms[i] = arm;
	});
	P.tailSwish = 24 * late * over;
	P.tailLift = 22 * over * Math.abs(late);
	P.brow = [4 * back + 2, 4 * back + 2];
	P.slams = [0.375, 0.545];
}
function tease(P, t, K) {
	let out = K(0, 0, 0.06, 0, 0.12, -0.12, 0.24, 1.1, 0.3, 1, 0.82, 1, 0.92, 0, 1, 0),
		g = clamp(out);
	let jab = pulse(t, 0.4, 0.11) + pulse(t, 0.58, 0.11);
	P.arms[0] = {
		wrist: [lerp(-24, -92, out) - 14 * jab, lerp(93, 14, out)],
		bend: lerp(-13, -6, g),
		angle: lerp(0.12, 1.57, g),
		front: g > 0.08,
		hand: g > 0.5 ? 'point' : 'rest',
		reach: g
	};
	P.shrugLift = [9 * g + 4 * jab, 0];
	P.hip[0] += 8 * out - 5 * jab;
	P.lean += -6 * out - 7 * jab;
	P.headX += -6 * out - 5 * jab;
	P.yaw = K(0, 0, 0.1, 0.25, 0.24, -0.24, 0.82, -0.2, 0.92, 0, 1, 0);
	P.tilt += K(0, 0, 0.14, 0.06, 0.3, -0.14, 0.82, -0.12, 0.92, 0, 1, 0) - 0.04 * jab;
	P.wink = K(0, 0, 0.3, 0, 0.36, 1, 0.74, 1, 0.8, 0, 1, 0);
	P.tongueOut = K(0, 0, 0.32, 0, 0.4, 1.15, 0.46, 1, 0.74, 1, 0.8, 0, 1, 0);
	P.brow = [-2 * g, 6 * g];
	P.blink = Math.max(blinkAt(t, 0.1), blinkAt(t, 0.9));
	P.sy = 1 + K(0, 0, 0.1, -0.04, 0.26, 0.04, 0.34, 0, 1, 0) + 0.02 * jab;
	P.tailSwish = 18 * sin(t * TAU * 4) * g;
}
function scurry(P, t) {
	let q = t * TAU,
		step = sin(q),
		hop = Math.abs(cos(q));
	P.hip[1] -= 14 * hop;
	P.lean -= 10;
	P.headX -= 8;
	P.yaw = 0.5;
	P.tilt = 0.07 * step;
	P.stride = [30 * step, -30 * step];
	P.lift = [30 * Math.max(0, cos(q)), 30 * Math.max(0, -cos(q))];
	[-1, 1].forEach((s, i) => {
		P.arms[i] = {
			wrist: [s * 40 + 24 * step * s, 48 - 26 * step * s],
			bend: s * 30,
			angle: s * 0.9,
			front: false,
			hand: 'rest'
		};
	});
	P.mouth = 0.55;
	P.tailSwish = 22 * step;
	P.tailLift = 18 * hop;
}
function crawl(P, t) {
	let q = t * TAU,
		ext = pulse(t, 0.18, 0.72),
		land = pulse(t, 0, 0.16),
		arch = spline(t, 0, 0.55, 0.1, 1, 0.26, 0.15, 0.5, -0.12, 0.8, 0, 0.92, 0.35, 1, 0.55),
		height = spline(t, 0, 0, 0.12, -3, 0.3, 10, 0.52, 46, 0.74, 30, 0.9, 6, 1, 0),
		nose = spline(t, 0, -6, 0.12, -10, 0.3, 6, 0.5, 14, 0.72, 2, 0.9, -12, 1, -6),
		reach = spline(t, 0, 60, 0.14, 24, 0.24, -8, 0.4, 44, 0.62, 70, 0.82, 74, 1, 60),
		airArm = spline(t, 0, 0, 0.16, 0, 0.34, 1, 0.8, 1, 1, 0),
		hindX = spline(t, 0, 22, 0.1, 14, 0.28, -56, 0.4, -66, 0.55, -58, 0.8, -8, 1, 22),
		hindUp = spline(t, 0, 22, 0.1, 0, 0.28, 0, 0.4, 26, 0.55, 30, 0.8, 34, 1, 22),
		trail = pulse(t, 0.24, 0.62),
		hipX = -52;
	P.hip = [hipX, 378 - height];
	P.lean = 112 + 20 * ext - 14 * arch;
	P.rise = 96 + nose;
	P.arch = 8 + 34 * arch;
	P.headX = 40 + 8 * ext;
	P.headY = 56 + 5 * arch - 4 * ext;
	P.side = true;
	P.yaw = 1;
	P.pitch = 0.06 - 0.06 * ext;
	P.tilt = spline(t, 0, 0.1, 0.2, -0.14, 0.45, -0.04, 0.65, 0.14, 0.85, 0.16, 1, 0.1);
	P.sy = 1 - 0.05 * land + 0.03 * ext;
	P.hop = height / 46;
	let chestX = hipX + P.lean,
		chestY = P.hip[1] - 115 + P.rise;
	P.stride = [-1, 1].map((s, i) => hipX + hindX + (i ? 7 : -7) - s * 39);
	P.lift = [-1, 1].map((s, i) => hindUp + (i ? 0 : 4) + height);
	P.footAngle = [1.05 * trail, 1.05 * trail];
	P.tuck = 0.4 * arch;
	[-1, 1].forEach((s, i) => {
		let ground = 404,
			flight = chestY + 54 + (i ? 0 : 6),
			wy = ground + (flight - ground) * airArm;
		P.arms[i] = {
			world: true,
			wrist: [chestX + reach + (i ? 9 : -9), wy],
			bend: 0,
			angle: lerp(0.2, 1.3, airArm),
			front: false,
			hand: 'rest'
		};
	});
	P.mouth = 0.3 + 0.35 * ext;
	P.tailUp = 0.16 + 0.34 * arch - 0.12 * ext;
	P.tailWave = 0.5;
	P.tailPhase = q;
}
function yank(P, t) {
	let tug = spline(t, 0, 0, 0.16, 0, 0.36, 0.4, 0.48, 0.34, 0.68, 0.76, 0.78, 0.7, 1, 1);
	let strain = pulse(t, 0.16, 0.2) + pulse(t, 0.48, 0.2) + pulse(t, 0.78, 0.22);
	P.hip[1] += 22 * tug;
	P.rise += 14 * tug;
	P.sy = 1 + 0.05 * (1 - tug) - 0.03 * strain;
	P.pitch = -0.14 * (1 - tug) + 0.12 * tug;
	P.gaze = [0, -1 + 1.6 * tug];
	[-1, 1].forEach((s, i) => {
		P.arms[i] = {
			wrist: [s < 0 ? 66 : 84, lerp(s < 0 ? -72 : -108, 34, tug)],
			bend: s < 0 ? 24 : 14,
			angle: lerp(2.3, 1.5, tug),
			front: true,
			overHead: false,
			rooted: true,
			hand: 'grip'
		};
	});
	P.yaw = 0.55;
	P.headX += 10;
	P.lean += 8;
	P.browTilt = -0.35;
	P.brow = [-2, -2];
	P.mouth = 0.45 * strain;
	P.tailSwish = 16 * strain;
}
const motions = { idle, laugh, yank, tease, scurry, crawl };
function pose(m, t) {
	let P = basePose(t),
		K = (...k) => spline(t, ...k);
	for (let i = 0; i < 2; i++) P.arms[i] = restArm(i ? 1 : -1, t);
	motions[m](P, t, K);
	P.chest = plus(P.hip, P.lean, -115 + P.rise);
	P.head = plus(P.chest, P.headX, -78 + P.headY);
	return P;
}

const SAMPLES = 180,
	followCache = new Map();
function follow(m, name, read, stiffness, damping) {
	const id = m + name;
	if (!followCache.has(id)) {
		let out = new Float32Array(SAMPLES),
			x = read(pose(m, 0)),
			v = 0,
			dt = 3 / SAMPLES;
		for (let i = 0; i < SAMPLES * 3; i++) {
			let target = read(pose(m, (i % SAMPLES) / SAMPLES));
			for (let k = 0; k < 4; k++) {
				v += ((stiffness * (target - x) - damping * v) * dt) / 4;
				x += (v * dt) / 4;
			}
			out[i % SAMPLES] = x - target;
		}
		followCache.set(id, out);
	}
	const table = followCache.get(id);
	return (t) => {
		let f = t * SAMPLES,
			i = Math.floor(f) % SAMPLES;
		return lerp(table[i], table[(i + 1) % SAMPLES], f % 1);
	};
}

function projector(yaw, pitch) {
	const RX = 66,
		RY = 56,
		CY = -3,
		cy = cos(yaw),
		sy = sin(yaw),
		cp = cos(pitch),
		sp = sin(pitch);
	const project = ([x, y]) => {
		let nx = x / RX,
			ny = (y - CY) / RY,
			len = Math.hypot(nx, ny),
			nz = len < 1 ? Math.sqrt(1 - len * len) : 0;
		let X = nx * cy + nz * sy,
			Z = -nx * sy + nz * cy,
			Y = ny * cp + Z * sp;
		Z = Z * cp - ny * sp;
		if (Z < 0) {
			let l = Math.hypot(X, Y) || 1,
				edge = Math.max(1, len);
			X *= edge / l;
			Y *= edge / l;
		}
		return [X * RX, Y * RY + CY, Z];
	};
	return Object.assign(project, { yaw, pitch });
}

function trace(segments, P, closed) {
	let first = true;
	c.beginPath();
	for (let seg of segments) {
		for (let i = 0; i <= 14; i++) {
			let u = i / 14,
				v = 1 - u,
				pt =
					seg.length === 4
						? [0, 1].map(
								(a) =>
									v * v * v * seg[0][a] +
									3 * v * v * u * seg[1][a] +
									3 * v * u * u * seg[2][a] +
									u * u * u * seg[3][a]
							)
						: [0, 1].map((a) => v * v * seg[0][a] + 2 * v * u * seg[1][a] + u * u * seg[2][a]);
			let [x, y] = P(pt);
			if (first) {
				c.moveTo(x, y);
				first = false;
			} else c.lineTo(x, y);
		}
	}
	if (closed) c.closePath();
}
function paint(f, s, w = 2.5) {
	if (f) {
		c.fillStyle = f;
		c.fill();
	}
	if (s) {
		c.strokeStyle = s;
		c.lineWidth = w;
		c.stroke();
	}
}
function ring(cx, cy, rx, ry, P) {
	c.beginPath();
	for (let i = 0; i < 24; i++) {
		let a = (i / 24) * TAU,
			[x, y] = P([cx + rx * cos(a), cy + ry * sin(a)]);
		i ? c.lineTo(x, y) : c.moveTo(x, y);
	}
	c.closePath();
}

function headOutline(sway) {
	let ca = cos(sway),
		sa = sin(sway),
		turn = (x, y) => [x * ca - (y + 47) * sa, x * sa + (y + 47) * ca - 47];
	return (
		'M-34 37 C-83 22 -56 -39 -17 -47 Q' +
		turn(9, -52) +
		' ' +
		turn(-5, -65) +
		' C' +
		turn(11, -67) +
		' ' +
		turn(21, -55) +
		' 13 -47 C58 -40 82 23 34 37 Q0 48 -34 37Z'
	);
}

function drawEar(s, P, flop) {
	let yaw = P.yaw,
		pitch = P.pitch,
		x = s * 53 * cos(yaw) - 12 * sin(yaw),
		y = -3 - 19 * cos(pitch) - 14 * sin(pitch);
	at([x, y], flop * s, () => {
		oval(0, 0, 15, 14, fur, ink);
		oval(0, 1, 9, 8, paw);
	});
}

function drawFace(S, sway) {
	let P = projector(S.yaw * 0.62, S.pitch),
		pitch = S.pitch,
		down = smooth(0.3, 1.05, pitch),
		face = 1 - smooth(0.68, 0.76, pitch);
	for (let s of [-1, 1]) drawEar(s, P, sway.ear);
	const HEAD = headOutline(sway.tuft);
	path(HEAD, fur, null);
	c.save();
	c.clip(new Path2D(HEAD));
	trace(
		[
			[
				[-55, 1],
				[-45, -17],
				[0, -8]
			],
			[
				[0, -8],
				[44, -17],
				[55, 1]
			],
			[
				[55, 1],
				[59, 42],
				[0, 44]
			],
			[
				[0, 44],
				[-59, 42],
				[-55, 1]
			]
		],
		P,
		true
	);
	paint(cream);
	if (face > 0.02) {
		c.globalAlpha = face;
		for (let s of [-1, 1]) drawEye(s, P, S);
		c.globalAlpha = 1;
	}
	drawMouth(P, S, 1 - smooth(0.75, 1.1, pitch));
	for (let s of [-1, 1]) {
		let w = sway.whisker * s;
		trace(
			[
				[
					[s * 42, 0],
					[s * 62, -6],
					[s * 82, 6 + w]
				],
				[
					[s * 82, 6 + w],
					[s * 62, -1],
					[s * 42, 0]
				]
			],
			P,
			true
		);
		paint(ink, ink, 1);
		trace(
			[
				[
					[s * 42, 8],
					[s * 62, 7],
					[s * 77, 19 + w]
				],
				[
					[s * 77, 19 + w],
					[s * 60, 10],
					[s * 42, 8]
				]
			],
			P,
			true
		);
		paint(ink, ink, 1);
	}
	c.restore();
	path(HEAD, null, ink, 3);
	if (down > 0) {
		let edge = lerp(-48, 11, down),
			side = lerp(-34, -3, down);
		c.save();
		c.clip(new Path2D(HEAD));
		path(
			'M-90 -90 L90 -90 L90 ' +
				side +
				' Q48 ' +
				(edge - 12) +
				' 17 ' +
				(edge - 2) +
				' Q8 ' +
				(edge + 3) +
				' 0 ' +
				(edge + 9) +
				' Q-8 ' +
				(edge + 3) +
				' -17 ' +
				(edge - 2) +
				' Q-48 ' +
				(edge - 12) +
				' -90 ' +
				side +
				'Z',
			fur,
			null
		);
		oval(0, 45, 46 * down, 18 * down, cream);
		c.restore();
		path(HEAD, null, ink, 3);
		c.globalAlpha = down;
		for (let side of [-1, 1]) {
			path(
				'M' + [side * 30, 34] + ' Q' + [side * 52, 31] + ' ' + [side * 69, 38 + sway.whisker],
				null,
				ink,
				2.2
			);
			path(
				'M' + [side * 28, 39] + ' Q' + [side * 46, 41] + ' ' + [side * 60, 52 + sway.whisker],
				null,
				ink,
				2.2
			);
		}
		c.globalAlpha = 1;
	}
	if (down > 0) {
		c.globalAlpha = smooth(0.35, 0.8, down);
		path('M-8 -14 C-9 -27 11 -29 10 -17 Q9 -10 2 -12', null, ink, 3);
		c.globalAlpha = 1;
	}
	drawNose(P, S);
}

function drawEye(s, P, S) {
	let ex = s * 24,
		ey = -15,
		[, , z] = P([ex, ey]);
	if (z < 0.12) return;
	let lid = Math.max(S.blink, s > 0 ? S.wink : 0, smooth(0.3, 0.55, P.pitch)),
		gx = S.gaze[0] * 3.2,
		gy = S.gaze[1] * 2.4;
	if (S.joy > 0.5) {
		trace(
			[
				[
					[ex - 9, ey + 3],
					[ex, ey - 14],
					[ex + 9, ey + 3]
				]
			],
			P
		);
		paint(null, ink, 4);
	} else if (lid > 0.7) {
		trace(
			[
				[
					[ex - 8, ey],
					[ex, ey + 7],
					[ex + 8, ey]
				]
			],
			P
		);
		paint(null, ink, 3.4);
	} else if (S.wide > 0.05) {
		let w = S.wide;
		ring(ex, ey, 6.4 + 5.5 * w, 8.4 + 4.6 * w, P);
		paint('white', ink, 2.5);
		ring(ex + gx - s * 2 * w, ey + 1, 6.2 - 2.2 * w, 8.2 - 3.4 * w, P);
		paint('#201313');
		ring(ex + gx - s * 2 * w - 1.5, ey - 2, 1.7, 1.9, P);
		paint('white');
	} else {
		ring(ex + gx, ey + gy, 6.4, 8.5 * (1 - lid), P);
		paint('#201313');
		c.save();
		c.clip();
		ring(ex + gx - 1.6, ey + gy - 3, 2.3, 2.8, P);
		paint('white');
		ring(ex + gx + 2.2, ey + gy + 3.2, 1.1, 1.2, P);
		paint('white');
		if (S.lid > 0.02) {
			let h = -9 + 17 * S.lid;
			trace(
				[
					[
						[ex - 14, ey - 16],
						[ex + 14, ey - 16]
					].concat([[ex + 14, ey - 16]]),
					[
						[ex + 14, ey + h],
						[ex, ey + h],
						[ex - 14, ey + h]
					]
				],
				P,
				true
			);
			paint(cream);
		}
		c.restore();
		if (S.lid > 0.02) {
			let h = -9 + 17 * S.lid;
			trace(
				[
					[
						[ex - 8, ey + h],
						[ex, ey + h - 1],
						[ex + 8, ey + h]
					]
				],
				P
			);
			paint(null, ink, 2.8);
		}
	}
	let by = -32 - S.brow[s < 0 ? 0 : 1] - 5 * S.wide,
		tilt = S.browTilt * s * 9;
	trace(
		[
			[
				[ex - 8, by + tilt],
				[ex, by - 7],
				[ex + 9, by + 1 - tilt]
			],
			[
				[ex + 9, by + 1 - tilt],
				[ex, by - 2],
				[ex - 8, by + tilt]
			]
		],
		P,
		true
	);
	paint(ink, ink, 1.4);
}

function drawMouth(P, S, visible) {
	if (visible <= 0.02) return;
	c.globalAlpha = visible;
	let open = S.mouth,
		w = 19 + 6 * clamp(open);
	if (S.frown > 0.5) {
		trace(
			[
				[
					[-16, 23],
					[-14, 8],
					[0, 9]
				],
				[
					[0, 9],
					[14, 8],
					[16, 23]
				],
				[
					[16, 23],
					[0, 17 + 4 * sin(S.shake * 9)],
					[-16, 23]
				]
			],
			P,
			true
		);
		paint('#642630', ink, 2.5);
	} else if (S.flat > 0.5) {
		trace(
			[
				[
					[0, 5],
					[0, 10],
					[0, 14]
				]
			],
			P
		);
		paint(null, ink, 2.5);
		trace(
			[
				[
					[-15, 18],
					[0, 11],
					[15, 15]
				]
			],
			P
		);
		paint(null, ink, 2.8);
	} else if (open > 0.06) {
		let drop = 34 * open;
		const shape = [
			[
				[-w, 9],
				[0, 15],
				[w, 9]
			],
			[
				[w, 9],
				[w * 0.82, 9 + drop],
				[0, 11 + drop]
			],
			[
				[0, 11 + drop],
				[-w * 0.82, 9 + drop],
				[-w, 9]
			]
		];
		trace(shape, P, true);
		paint('#652526');
		c.save();
		c.clip();
		ring(0, 11 + drop, w * 0.7, drop * 0.42, P);
		paint('#ff8782');
		if (open > 0.55) {
			for (let s of [-1, 1]) {
				trace(
					[
						[
							[s * 15, 8],
							[s * 12, 20],
							[s * 8, 19]
						],
						[
							[s * 8, 19],
							[s * 6, 14],
							[s * 6, 9]
						]
					],
					P,
					true
				);
				paint('#fff9e9', ink, 1);
			}
		}
		c.restore();
		trace(shape, P, true);
		paint(null, ink, 2.5);
		trace(
			[
				[
					[0, 4],
					[0, 8],
					[0, 12]
				]
			],
			P
		);
		paint(null, ink, 2.5);
	} else {
		trace(
			[
				[
					[0, 4],
					[0, 8],
					[0, 11]
				],
				[
					[0, 11],
					[-13, 24],
					[-26, 10]
				]
			],
			P
		);
		paint(null, ink, 2.5);
		trace(
			[
				[
					[0, 11],
					[13, 24],
					[26, 10]
				]
			],
			P
		);
		paint(null, ink, 2.5);
		if (S.tongueOut > 0.05) {
			let drop = 15 * S.tongueOut,
				tongue = [
					[
						[-2, 16],
						[9, 20],
						[18, 15]
					],
					[
						[18, 15],
						[19, 17 + drop],
						[10, 18 + drop]
					],
					[
						[10, 18 + drop],
						[0, 18 + drop],
						[-2, 16]
					]
				];
			trace(tongue, P, true);
			paint('#ff8782', ink, 2.4);
			trace(
				[
					[
						[8, 19],
						[9, 22],
						[9, 15 + drop]
					]
				],
				P
			);
			paint(null, '#d65a63', 1.6);
		}
	}
	c.globalAlpha = 1;
}

function drawNose(P, S) {
	let [x, y] = P([0, -5]),
		down = smooth(0.4, 1.1, S.pitch);
	y = Math.min(y, lerp(40, 39, down));
	at([x, y], 0, () => {
		c.scale(1, lerp(1, 0.78, down));
		path('M-14 -4 C-13 -12 13 -12 14 -4 Q14 2 0 8 Q-14 2 -14 -4Z', '#482018', ink, 2);
		oval(3 - S.yaw * 5, -6, 5, 1.4, 'white');
	});
}

function armGeometry(s, S, A) {
	let shoulder = plus(
		S.chest,
		s * (31 + 5 * clamp(S.shrugLift[s < 0 ? 0 : 1] / 30)),
		12 - S.shrugLift[s < 0 ? 0 : 1]
	);
	let wrist = A.world ? A.wrist : plus(shoulder, A.wrist[0], A.wrist[1]);
	let dx = wrist[0] - shoulder[0],
		dy = wrist[1] - shoulder[1],
		len = Math.hypot(dx, dy) || 1;
	let mid = between(shoulder, wrist, 0.5);
	let control = [
		mid[0] + (Math.abs(dy) / len) * A.bend * 1.35,
		mid[1] + (A.front ? 12 : 8) * clamp(1 - Math.abs(dy) / len)
	];
	if (A.elbow) control = between(control, plus(shoulder, ...A.elbow), A.reach);
	return { shoulder, wrist, control, s, A };
}

function quadPoints(a, b, d, from, to) {
	let out = [];
	for (let i = 0; i <= 24; i++) {
		let u = lerp(from, to, i / 24),
			v = 1 - u;
		out.push([
			v * v * a[0] + 2 * v * u * b[0] + u * u * d[0],
			v * v * a[1] + 2 * v * u * b[1] + u * u * d[1]
		]);
	}
	return 'M' + out.join(' L');
}

function armPaths(G) {
	let root = plus(G.shoulder, -G.s * 14, 8);
	return {
		full:
			'M' +
			root +
			' L' +
			G.shoulder +
			' ' +
			quadPoints(G.shoulder, G.control, G.wrist, 0, 1).replace('M', 'L'),
		root
	};
}

function handAngle(G) {
	let dx = G.wrist[0] - G.control[0],
		dy = G.wrist[1] - G.control[1];
	let axis = Math.atan2(G.s * dx, dy),
		delta = Math.atan2(sin(G.A.angle - axis), cos(G.A.angle - axis));
	return axis + 0.85 * Math.tanh(delta / 0.9);
}

function drawHand(G, S) {
	let kind = G.A.hand,
		angle = handAngle(G);
	if (kind === 'point') {
		drawPoint(G);
		return;
	}
	at(G.wrist, 0, () => {
		c.scale(G.s, 1);
		c.rotate(-angle);
		if (kind === 'open') {
			path(
				'M-14 -6 C-15 3 -26 5 -23 13 Q-19 17 -13 12 C-18 25 -8 32 -5 21 C-5 36 8 36 7 22 C11 32 21 25 14 15 Q18 6 14 -6Z',
				paw,
				null
			);
			path(
				'M-14 -6 C-15 3 -26 5 -23 13 Q-19 17 -13 12 C-18 25 -8 32 -5 21 C-5 36 8 36 7 22 C11 32 21 25 14 15 Q18 6 14 -6',
				null,
				ink,
				2.8
			);
			oval(0, 8, 7, 6, '#a4644a');
		} else {
			path(
				'M-14 -6 C-14 1 -19 6 -18 13 Q-17 20 -11 16 C-10 28 -4 31 0 27 Q6 32 9 25 C16 26 18 9 14 -6Z',
				paw,
				null
			);
			path(
				'M-14 -6 C-14 1 -19 6 -18 13 Q-17 20 -11 16 C-10 28 -4 31 0 27 Q6 32 9 25 C16 26 18 9 14 -6',
				null,
				ink,
				2.8
			);
			path('M0 27 Q-2 23 -2 19 M9 25 Q8 21 7 18 M-11 16 L-10 11', null, ink, 1.65);
		}
	});
	cuff(G.wrist, [G.wrist[0] - G.control[0], G.wrist[1] - G.control[1]], 12.5);
}

function drawPoint(G) {
	let aim = Math.atan2(G.wrist[1] - G.control[1], G.wrist[0] - G.control[0]);
	at(G.wrist, aim, () => {
		path('M6 -9 L34 -8 C43 -8 43 3 34 3 L6 4Z', paw, ink, 2.8);
		path('M-6 -13 C8 -17 21 -10 19 0 C24 6 18 13 12 11 C13 18 2 20 -2 15 L-6 13Z', paw, ink, 2.8);
		path('M12 11 Q8 8 3 9 M19 1 Q13 -1 8 2', null, ink, 1.7);
	});
	cuff(G.wrist, [G.wrist[0] - G.control[0], G.wrist[1] - G.control[1]], 12.5);
}

function drawArm(G) {
	if (G.A.front) {
		taperedEdges(G.shoulder, G.control, G.wrist, 12.5, 0.26);
		if (G.A.rooted) path(quadPoints(G.shoulder, G.control, G.wrist, 0, 1), null, fur, 25);
		else limb(quadPoints(G.shoulder, G.control, G.wrist, 0.12, 1), fur, 25);
	}
}

function slamState(t, slams) {
	let lift = 0,
		hit = 0,
		age = 1;
	for (let at of slams) {
		let u = t - at;
		if (u > -0.11 && u < 0) lift += spline(u, -0.11, 0, -0.05, 1, -0.024, 0.92, 0, 0);
		if (u >= 0 && u < 0.13) {
			age = u / 0.13;
			hit = 1 - age;
			lift += 0.16 * sin(clamp(age * 1.6) * pi);
		}
	}
	return { lift, hit, age };
}

function drawSideTail(S, sway) {
	const N = 18,
		length = 118;
	let [x, y] = S.hip,
		px = x - 26,
		py = y - 22,
		a = 0,
		spine = [[px, py, 0]],
		seg = length / N;
	for (let i = 1; i <= N; i++) {
		let u = i / N;
		a = S.tailUp + S.tailWave * u ** 1.2 * sin(S.tailPhase - 4.4 * u) - 0.011 * sway.tail * u;
		px -= seg * cos(a);
		py -= seg * sin(a);
		spine.push([px, py, a]);
	}
	let top = [],
		low = [];
	spine.forEach(([sx, sy, ang], i) => {
		let u = i / N,
			half = lerp(23, 7, u ** 0.85),
			nx = -sin(ang),
			ny = cos(ang);
		top.push([sx + nx * half, sy + ny * half]);
		low.push([sx - nx * half, sy - ny * half]);
	});
	let [tx, ty, ta] = spine[N],
		cap = [];
	for (let j = 1; j < 6; j++) {
		let f = ta + pi / 2 + (pi * j) / 6;
		cap.push([tx - 7 * sin(f), ty + 7 * cos(f)]);
	}
	path('M' + top.join(' L') + ' L' + cap.join(' L') + ' L' + low.reverse().join(' L') + 'Z', fur);
	return spine;
}

function drawTail(t, S, sway) {
	if (S.side) return drawSideTail(S, sway);
	let [x, y] = S.hip,
		q = t * TAU,
		slam = slamState(t, S.slams),
		up = slam.lift,
		flat = slam.hit * slam.hit;
	let tip = [
		x - 170 + 32 * S.spread,
		y + 56 + 11 * sin(q - 1.3) + 24 * S.air - S.tailLift + sway.tail + S.tailSwish * 0.8
	];
	let mid = [
		x - 97 + 0.3 * S.tailSwish,
		y + 22 + 8 * sin(q - 0.65) + 19 * S.air - 0.35 * S.tailLift + 0.5 * sway.tail
	];
	tip[1] = Math.min(tip[1], FLOOR - 9);
	mid[1] = Math.min(mid[1], FLOOR - 26);
	if (flat > 0) {
		tip[1] = lerp(tip[1], FLOOR - 9, smooth(0, 0.5, flat));
		mid[1] = lerp(mid[1], FLOOR - 27, smooth(0, 0.5, flat));
	}
	let root = [x, y + 18],
		angle = 0.62 * up;
	at(root, angle, () => {
		c.scale(1 + 0.06 * flat, 1);
		c.translate(-root[0], -root[1]);
		path(
			'M' +
				[x, y - 5] +
				' Q' +
				[mid[0] + 28, mid[1]] +
				' ' +
				[mid[0] + 4, mid[1]] +
				' l-11 -4 3 5 -10 -2 3 4 L' +
				[mid[0] - 19, mid[1] + 3] +
				' Q' +
				[tip[0] + 14, tip[1] - 34] +
				' ' +
				tip +
				' C' +
				[tip[0] - 6, tip[1] + 17] +
				' ' +
				[mid[0], mid[1] + 29] +
				' ' +
				[x, y + 38] +
				'Z',
			fur
		);
	});
	return [S.hip, mid, tip];
}

function slamEffects(S, slam) {
	if (slam.hit <= 0) return;
	let u = slam.age,
		x = S.hip[0] - 162,
		fade = 1 - u,
		out = 1 - (1 - u) ** 3;
	c.globalAlpha = fade;
	c.beginPath();
	c.ellipse(x, FLOOR, 22 + 68 * out, 5 + 9 * out, 0, 0, TAU);
	paint(null, ink, 3.5 * fade + 0.5);
	for (let [dx, dy, r] of [
		[-44, -5, 11],
		[-24, -14, 8],
		[30, -10, 9],
		[50, -3, 12],
		[4, -20, 6]
	])
		oval(
			x + dx * (0.5 + out),
			FLOOR - 2 + dy * (0.4 + out),
			r * (0.55 + 0.6 * out) * (1 - u * 0.4),
			r * (0.45 + 0.5 * out) * (1 - u * 0.4),
			'#f1e2d2',
			'#a98f79'
		);
	c.globalAlpha = clamp(fade * 1.5);
	for (let a of [-2.85, -2.35, -1.75, -1.15, -0.5])
		path(
			'M' +
				[x + cos(a) * (28 + 34 * out), FLOOR - 6 + sin(a) * (24 + 30 * out)] +
				' L' +
				[x + cos(a) * (46 + 52 * out), FLOOR - 6 + sin(a) * (40 + 48 * out)],
			null,
			ink,
			4.5 * fade + 0.6
		);
	c.globalAlpha = 1;
}

function legs(S) {
	let out = [];
	for (let s of [-1, 1]) {
		let base = plus(S.hip, s * 30, 0),
			i = s < 0 ? 0 : 1,
			ankle = [s * (39 + 70 * S.spread) + S.stride[i], 412 - 104 * S.air - S.lift[i]];
		let knee = [
			(base[0] + ankle[0]) / 2 + s * (9 + 22 * Math.max(0, S.tuck)),
			(base[1] + ankle[1]) / 2 - 12 * S.spread
		];
		out.push({ s, base, knee, ankle });
	}
	return out;
}

function drawFoot(L, S) {
	at(L.ankle, -L.s * S.spread * 0.8 + (S.footAngle ? S.footAngle[L.s < 0 ? 0 : 1] : 0), () => {
		c.scale(L.s, 1);
		path('M-17 -7 Q-20 11 -13 15 Q9 20 42 13 C54 12 40 -7 16 -7 Q0 -13 -17 -7Z', paw, ink, 3);
		path('M25 13 Q24 6 18 4 M35 13 Q34 7 28 5', null, ink, 1.8);
		path('M-9 9 Q4 13 14 9', null, '#9a563c', 2.2);
	});
	cuff(L.ankle, [L.ankle[0] - L.knee[0], L.ankle[1] - L.knee[1]], 16);
}

function cuff(joint, direction, half) {
	at(joint, -Math.atan2(direction[0], direction[1]), () => {
		let h = half;
		path(
			'M' +
				[-h, -17] +
				' L' +
				[-h, -5] +
				' Q' +
				[-h * 0.8, -1] +
				' ' +
				[-h * 0.62, 3] +
				' L' +
				[-h * 0.38, -4] +
				' Q' +
				[-h * 0.18, 0] +
				' 0 5 L' +
				[h * 0.24, -4] +
				' Q' +
				[h * 0.45, -1] +
				' ' +
				[h * 0.64, 3] +
				' L' +
				[h * 0.8, -5] +
				' Q' +
				[h * 0.94, -6] +
				' ' +
				[h, -8] +
				' L' +
				[h, -17] +
				'Z',
			fur,
			null
		);
	});
}

function limb(d, color, width) {
	c.lineCap = 'butt';
	path(d, null, color, width);
	c.lineCap = 'round';
}

function curvePoint(a, b, d, u) {
	let v = 1 - u;
	return [0, 1].map((i) => v * v * a[i] + 2 * v * u * b[i] + u * u * d[i]);
}

function taperedEdges(a, b, d, half, from) {
	for (let side of [-1, 1]) {
		let last = null;
		for (let i = 0; i <= 30; i++) {
			let u = lerp(from, 1, i / 30),
				p = curvePoint(a, b, d, u),
				n = curvePoint(a, b, d, Math.min(1, u + 0.01)),
				m = curvePoint(a, b, d, Math.max(0, u - 0.01));
			let dx = n[0] - m[0],
				dy = n[1] - m[1],
				len = Math.hypot(dx, dy) || 1,
				e = [p[0] - (dy / len) * half * side, p[1] + (dx / len) * half * side];
			if (last) path('M' + last + ' L' + e, null, ink, 6 * smooth(from, from + 0.2, u) + 0.01);
			last = e;
		}
	}
}

function sideTorso(S) {
	let [x, y] = S.hip,
		[a, h] = S.chest,
		y0 = y - 28,
		y1 = h - 12,
		lift = 1.33 * (S.arch || 0),
		spine = [],
		N = 20;
	const P = [
		[x, y0],
		[x + 0.3 * (a - x), y0 + 0.3 * (y1 - y0) - lift],
		[x + 0.7 * (a - x), y0 + 0.7 * (y1 - y0) - 0.8 * lift],
		[a, y1]
	];
	for (let i = 0; i <= N; i++) {
		let u = i / N,
			v = 1 - u,
			w = [v ** 3, 3 * u * v * v, 3 * u * u * v, u ** 3],
			d = [
				3 * v * v * (P[1][0] - P[0][0]) + 6 * u * v * (P[2][0] - P[1][0]) + 3 * u * u * (P[3][0] - P[2][0]),
				3 * v * v * (P[1][1] - P[0][1]) + 6 * u * v * (P[2][1] - P[1][1]) + 3 * u * u * (P[3][1] - P[2][1])
			],
			m = Math.hypot(d[0], d[1]) || 1,
			ang = Math.atan2(d[1], d[0]);
		spine.push({
			p: [0, 1].map((k) => w[0] * P[0][k] + w[1] * P[1][k] + w[2] * P[2][k] + w[3] * P[3][k]),
			n: [d[1] / m, -d[0] / m],
			r: lerp(43, 40, u),
			ang
		});
	}
	S.spine = spine;
	let out = spine.map(({ p, n, r }) => [p[0] + n[0] * r, p[1] + n[1] * r]);
	let end = spine[N];
	for (let j = 1; j < 8; j++) {
		let f = end.ang - pi / 2 + (pi * j) / 8;
		out.push([end.p[0] + end.r * cos(f), end.p[1] + end.r * sin(f)]);
	}
	for (let i = N; i >= 0; i--) {
		let { p, n, r } = spine[i];
		out.push([p[0] - n[0] * r, p[1] - n[1] * r]);
	}
	let start = spine[0];
	for (let j = 1; j < 8; j++) {
		let f = start.ang + pi / 2 + (pi * j) / 8;
		out.push([start.p[0] + start.r * cos(f), start.p[1] + start.r * sin(f)]);
	}
	return 'M' + out.join(' L') + 'Z';
}

function torsoPath(S) {
	if (S.side) return sideTorso(S);
	let [x, y] = S.hip,
		[a, h] = S.chest,
		[u, v] = S.head,
		top = Math.min(v + 28, h - 8);
	return (
		'M' +
		[u - 41, top] +
		' C' +
		[a - 24, h - 25] +
		' ' +
		[x - 46, h + 24] +
		' ' +
		[x - 55, y - 15] +
		' Q' +
		[x - 71, y + 46] +
		' ' +
		[x, y + 44] +
		' Q' +
		[x + 71, y + 46] +
		' ' +
		[x + 55, y - 15] +
		' C' +
		[x + 46, h + 24] +
		' ' +
		[a + 24, h - 25] +
		' ' +
		[u + 41, top] +
		'Z'
	);
}

function drawSideBelly(S, body) {
	let N = S.spine.length - 1,
		edge = (k) =>
			S.spine.map(({ p, n, r }, i) => {
				let f = k(i / N);
				return [p[0] - n[0] * r * f, p[1] - n[1] * r * f];
			});
	let inner = edge((u) => 1 - 0.46 * sin(u * pi) ** 0.6),
		outer = edge(() => 1.3);
	c.save();
	c.clip(new Path2D(body));
	path('M' + inner.join(' L') + ' L' + outer.reverse().join(' L') + 'Z', cream, null);
	c.restore();
	path(body, null, ink);
}

function drawBelly(S) {
	let [x, y] = S.hip,
		[a, h] = S.chest,
		[u, v] = S.head,
		top = Math.min(v + 24, h - 12);
	const edge = (s) => [
		[u + s * 31, top],
		[a + s * 5, h],
		[x + s * 36, y - 42],
		[x + s * 34, y + 2]
	];
	function side(s) {
		let [A, B, C, D] = edge(s),
			T = s < 0 ? 0.39 : 0.43;
		let row = [];
		for (let i = 0; i <= 40; i++) {
			let t = i / 40;
			row.push(
				A.map(
					(z, k) =>
						z * (1 - t) ** 3 +
						3 * B[k] * t * (1 - t) ** 2 +
						3 * C[k] * t * t * (1 - t) +
						D[k] * t ** 3
				)
			);
		}
		let n = Math.round(T * 40);
		row[n] = plus(row[n], s * 4, 3);
		row[n + 1] = plus(row[n + 1], -s * 0.7, -2);
		row[n + 2] = plus(row[n + 2], s * 2.8, 2);
		return s < 0 ? row : row.reverse();
	}
	path(
		'M' +
			side(-1).join(' L') +
			' C' +
			[x - 33, y + 53] +
			' ' +
			[x + 33, y + 53] +
			' ' +
			[x + 34, y + 2] +
			' L' +
			side(1).join(' L') +
			'Z',
		cream,
		null
	);
}

function drop(x, y, size, angle, alpha = 1) {
	c.globalAlpha = alpha;
	at([x, y], angle, () => {
		c.scale(size, size);
		path('M0 -12 Q-15 9 0 10 Q14 8 0 -12', '#8fd6ff', '#306183', 1.8);
		oval(-3, 3, 1.8, 3.2, 'white');
	});
	c.globalAlpha = 1;
}

function strokes(x, y, angle, spread, r0, r1, count, alpha, width = 4) {
	if (alpha <= 0.02) return;
	c.globalAlpha = clamp(alpha);
	for (let i = 0; i < count; i++) {
		let a = angle + (count > 1 ? (i / (count - 1) - 0.5) * spread : 0);
		path(
			'M' + [x + cos(a) * r0, y + sin(a) * r0] + ' L' + [x + cos(a) * r1, y + sin(a) * r1],
			null,
			ink,
			width
		);
	}
	c.globalAlpha = 1;
}

function effects(m, t, S) {
	let [hx, hy] = S.head;
	if (m === 'tease') {
		let u = clamp(pulse(t, 0.26, 0.12) + pulse(t, 0.41, 0.1) + pulse(t, 0.59, 0.1));
		strokes(S.hands[0][0] - 36, S.hands[0][1], pi, 1.6, 14, 20 + 18 * u, 4, u, 4.5);
	}
	if (m === 'laugh') {
		for (let [from, len] of [
			[0.12, 0.16],
			[0.37, 0.16],
			[0.52, 0.14],
			[0.66, 0.15]
		]) {
			let u = (t - from) / len;
			if (u > 0 && u < 1)
				for (let s of [-1, 1])
					strokes(
						hx + s * 66,
						hy - 24,
						s < 0 ? pi + 0.55 : -0.55,
						0.8,
						8 + 14 * u,
						20 + 22 * u,
						3,
						sin(u * pi),
						3.5
					);
		}
		for (let [from, s] of [
			[0.2, -1],
			[0.23, 1],
			[0.4, -1],
			[0.47, 1],
			[0.68, -1]
		]) {
			let u = (t - from) / 0.2;
			if (u > 0 && u < 1)
				drop(
					hx + s * (54 + 60 * u),
					hy - 8 - 46 * u + 92 * u * u,
					0.75,
					s * (-0.9 + 1.7 * u),
					1 - u * u
				);
		}
		let flick = (t - 0.84) / 0.1;
		if (flick > 0 && flick < 1)
			drop(
				hx + 70 + 48 * flick,
				hy - 26 - 20 * flick + 60 * flick * flick,
				0.8,
				0.6 + flick,
				1 - flick
			);
	}
}

export function drawOtter(context, m, t) {
	c = context;
	const k = c.canvas.width / VIEW.size;
	c.setTransform(1, 0, 0, 1, 0, 0);
	c.clearRect(0, 0, c.canvas.width, c.canvas.height);
	c.setTransform(k, 0, 0, k, -VIEW.x * k, -VIEW.y * k);
	c.lineCap = c.lineJoin = 'round';
	let S = pose(m, t);
	const lag = (name, read, stiff = 260, damp = 13) => follow(m, name, read, stiff, damp)(t);
	let bounce = lag('hy', (p) => p.head[1]),
		drift = lag('hx', (p) => p.head[0] + p.tilt * 60);
	let sway = {
		ear: clamp(-bounce * 0.025, -0.35, 0.35),
		tuft: clamp(drift * 0.025 + bounce * 0.01, -0.26, 0.26),
		whisker: clamp(bounce * 0.45, -8, 8),
		tail: clamp(lag('ty', (p) => p.hip[1] + p.rise, 150, 8) * 0.9, -28, 28)
	};
	let slam = slamState(t, S.slams),
		jolt = slam.hit ** 3 * 5 * sin(slam.age * 34);
	c.translate(0, jolt);
	oval(-4, FLOOR + 3, 108 * (1 - 0.3 * (S.hop || 0)), 9, '#35171014');
	slamEffects(S, slam);
	c.save();
	if (m === 'crawl') {
		c.translate(-10, FLOOR);
		c.scale(0.9, 0.9);
		c.translate(10, -FLOOR);
	}
	let sy = S.sy * S.sx ** -0.5,
		sx = S.sx * S.sy ** -0.62;
	c.translate(S.shake, FLOOR);
	c.scale(sx, sy);
	c.translate(0, -FLOOR);
	let feet = legs(S),
		geo = [armGeometry(-1, S, S.arms[0]), armGeometry(1, S, S.arms[1])];
	drawTail(t, S, sway);
	let body = torsoPath(S);
	for (let outer of [true, false]) {
		for (let L of feet)
			limb('M' + L.base + ' Q' + L.knee + ' ' + L.ankle, outer ? ink : fur, outer ? 38 : 32);
		for (let G of geo)
			limb(
				G.A.front
					? 'M' +
							plus(G.shoulder, -G.s * 14, 8) +
							' L' +
							G.shoulder +
							' ' +
							quadPoints(G.shoulder, G.control, G.wrist, 0, 0.42).replace('M', 'L')
					: armPaths(G).full,
				outer ? ink : fur,
				outer ? 31 : 25
			);
		path(body, fur, outer ? ink : null);
	}
	if (m === 'crawl') drawSideBelly(S, body);
	else drawBelly(S);
	for (let L of feet) drawFoot(L, S);
	let arms = (G) => {
		drawArm(G);
		drawHand(G, S);
	};
	let farArmFirst = geo.every((G) => G.A.rooted) ? [...geo].reverse() : geo;
	farArmFirst.filter((G) => !G.A.overHead).forEach(arms);
	at(S.head, S.tilt, () => drawFace(S, sway));
	geo.filter((G) => G.A.overHead).forEach(arms);
	S.hands = geo.map((G) => G.wrist);
	effects(m, t, S);
	c.restore();
	return ((S.hands[0][1] + S.hands[1][1]) / 2 - VIEW.y) / VIEW.size;
}
