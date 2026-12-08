/* eslint-disable */
// @ts-nocheck
let c;
function useCanvas(next) {
	c = next;
}
const ink = '#351710';
const fur = '#ff8026';
const cream = '#ffe8c7';
const paw = '#783e2c';
const sin = Math.sin;
const cos = Math.cos;
const pi = Math.PI;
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
const plus = ([x, y], u, v) => [x + u, y + v];
const TAU = pi * 2;
const lerp = (a, b, f) => a + (b - a) * f;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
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
const ballistic = (t, from, to) => {
	let u = (t - from) / (to - from);
	return u > 0 && u < 1 ? 4 * u * (1 - u) : 0;
};
const pulse = (t, at, len) => {
	let u = (t - at) / len;
	return u > 0 && u < 1 ? sin(u * pi) : 0;
};
const blinkAt = (t, at) => spline(t, at, 0, at + 0.018, 1, at + 0.03, 1, at + 0.065, 0);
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
function effectsBehind(m, t, S) {
	if (m !== 5) {
		if (m !== 8) oval(-4, 429, 108, 9, '#35171014');
		return;
	}
	oval(0, 429, 108 - 52 * S.air, 9 - 4 * S.air, '#35171018');
	let u = (t - 0.525) / 0.14;
	if (u > 0 && u < 1) {
		c.globalAlpha = 1 - u;
		for (let s of [-1, 1])
			for (let k = 0; k < 3; k++)
				oval(
					s * (62 + 70 * u + k * 17),
					423 - k * 5 * u * 3,
					(9 - k * 2) * (1 - u * 0.5),
					(7 - k * 1.6) * (1 - u * 0.5),
					'#ead9c8',
					'#bda58f'
				);
		c.globalAlpha = 1;
	}
}
function star(x, y, r, turn) {
	let points = [];
	for (let i = 0; i < 10; i++) {
		let a = (i * pi) / 5 - pi / 2 + turn,
			d = i % 2 ? r * 0.48 : r;
		points.push([x + cos(a) * d, y + sin(a) * d]);
	}
	path('M' + points.join(' L') + 'Z', '#ffd84a', ink, 2.4);
	oval(x - r * 0.2, y - r * 0.22, r * 0.14, r * 0.14, '#fff8cf');
}
function effects(m, t, S) {
	let [hx, hy] = S.head;
	if (m === 11) {
		let u = pulse(t, 0.55, 0.17);
		if (u > 0.1)
			at([hx + 74, hy - 58], u * 0.7, () => {
				c.scale(u, u);
				path('M0 -19 Q3 -4 19 0 Q3 4 0 19 Q-3 4 -19 0 Q-3 -4 0 -19Z', '#ffe27a', ink, 2);
			});
	}
	if (m === 12) {
		let u = clamp(pulse(t, 0.28, 0.14) + pulse(t, 0.47, 0.1) + pulse(t, 0.61, 0.1));
		strokes(S.hands[0][0] - 22, S.hands[0][1] - 26, pi + 0.35, 1.6, 14, 20 + 22 * u, 4, u, 4.5);
	}
	if (m === 10)
		for (let [from, x, y, r] of [
			[0.22, -104, -22, 19],
			[0.25, 100, -40, 23],
			[0.3, -76, -76, 14],
			[0.34, 70, -86, 12],
			[0.4, -116, 46, 12],
			[0.44, 112, 34, 16],
			[0.54, -100, -48, 16],
			[0.6, 92, -66, 18]
		]) {
			let u = (t - from) / 0.3;
			if (u <= 0 || u >= 1) continue;
			let size = spline(u, 0, 0, 0.22, 1.2, 0.36, 1, 0.72, 0.9, 1, 0),
				drift = 1 - (1 - u) ** 3;
			if (size > 0.3)
				star(hx + x * (0.7 + 0.36 * drift), hy + y - 14 * drift, r * size, -0.5 + 1.1 * drift);
		}
	if (m === 1) {
		let a = pulse(t, 0.26, 0.5) * Math.abs(sin(t * TAU * 5.5));
		for (let r of [34, 45]) {
			c.globalAlpha = a * (r < 40 ? 0.8 : 0.45);
			c.beginPath();
			c.arc(S.hands[1][0], S.hands[1][1] - 8, r, -1.2, 0.1);
			paint(null, ink, 3);
			c.beginPath();
			c.arc(S.hands[1][0], S.hands[1][1] - 8, r, pi + 0.1, pi + 1);
			paint(null, ink, 3);
		}
		c.globalAlpha = 1;
	}
	if (m === 2) {
		let u = pulse(t, 0.19, 0.14) + pulse(t, 0.45, 0.11);
		strokes(S.hands[0][0] - 52, S.hands[0][1], pi, 1.9, 6, 8 + 18 * u, 3, u);
	}
	if (m === 4) {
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
	if (m === 6 && S.wide > 0.05) {
		for (let [offset, s] of [
			[0, 1],
			[0.5, -1]
		]) {
			let u = (t * 3 + offset) % 1;
			drop(
				hx + s * (50 + 13 * u),
				hy - 38 + 44 * u * u,
				S.wide * (0.95 - 0.25 * u),
				s * -0.35,
				S.wide * (1 - u * u * u)
			);
		}
		strokes(hx, hy - 62, -pi / 2, 1.7, 10, 26, 5, pulse(t, 0.09, 0.14), 4);
	}
	if (m === 5) {
		let u = pulse(t, 0.33, 0.16);
		for (let s of [-1, 1]) strokes(s * 128, 150, s < 0 ? pi + 0.5 : -0.5, 1, 4, 8 + 20 * u, 3, u);
	}
	if (m === 7) {
		let u = pulse(t, 0.33, 0.2);
		at([hx + 68, hy - 62], u * 0.6, () => {
			c.scale(u, u);
			path('M0 -17 Q3 -3 17 0 Q3 3 0 17 Q-3 3 -17 0 Q-3 -3 0 -17Z', '#ffd175', ink, 2);
		});
	}
	if (m === 9) {
		let u = clamp(pulse(t, 0.25, 0.13) + pulse(t, 0.54, 0.11));
		let [x, y] = S.hands[1];
		for (let s of [-1, 1]) strokes(x, y, s < 0 ? pi : 0, 1.3, 48, 52 + 22 * u, 3, u, 5);
	}
}
function drawSun(t) {
	let x = -160,
		y = 70;
	for (let i = 0; i < 10; i++) {
		let a = (i * TAU) / 10 + (t * TAU) / 5,
			far = 43 + (i % 2 ? 5 : 0) + 3 * sin(t * TAU * 3);
		path(
			'M' + [x + cos(a) * 34, y + sin(a) * 34] + ' L' + [x + cos(a) * far, y + sin(a) * far],
			null,
			'#f6a821',
			6
		);
	}
	oval(x, y, 27, 27, '#ffd84a', ink);
	path('M-177,62 Q-172,52 -162,51', null, '#fff4ba', 4);
}
function flower(x, y, size, turn) {
	for (let i = 0; i < 5; i++) {
		let a = (i * TAU) / 5 + turn;
		oval(x + cos(a) * size, y + sin(a) * size, size * 0.78, size * 0.78, '#fff3e4');
	}
	oval(x, y, size * 0.62, size * 0.62, '#ffcc3d');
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
	return Object.assign(project, {
		yaw,
		pitch
	});
}
function trace(segments, P, closed) {
	let first = true;
	c.beginPath();
	for (let seg of segments)
		for (let i = 0; i <= 14; i++) {
			let u = i / 14,
				v = 1 - u;
			let [x, y] = P(
				seg.length === 4
					? [0, 1].map(
							(a) =>
								v * v * v * seg[0][a] +
								3 * v * v * u * seg[1][a] +
								3 * v * u * u * seg[2][a] +
								u * u * u * seg[3][a]
						)
					: [0, 1].map((a) => v * v * seg[0][a] + 2 * v * u * seg[1][a] + u * u * seg[2][a])
			);
			if (first) {
				c.moveTo(x, y);
				first = false;
			} else c.lineTo(x, y);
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
		pitch = P.pitch;
	at([s * 53 * cos(yaw) - 12 * sin(yaw), -3 - 19 * cos(pitch) - 14 * sin(pitch)], flop * s, () => {
		oval(0, 0, 15, 14, fur, ink);
		oval(0, 1, 9, 8, paw);
	});
}
function drawBlush(P, amount) {
	if (amount <= 0.02) return;
	for (let s of [-1, 1]) {
		let [x, y, z] = P([s * 37, 1]);
		if (z < 0.1) continue;
		at([x, y], s * 0.08, () => {
			c.scale(clamp(z * 1.35, 0.45, 1), 1);
			let glow = c.createRadialGradient(0, 0, 1, 0, 0, 15);
			glow.addColorStop(0, 'rgba(255,92,120,' + 0.78 * amount + ')');
			glow.addColorStop(0.62, 'rgba(255,112,128,' + 0.5 * amount + ')');
			glow.addColorStop(1, 'rgba(255,130,130,0)');
			c.scale(1, 0.62);
			oval(0, 0, 15, 15, glow);
			c.scale(1, 1 / 0.62);
			c.globalAlpha *= clamp(amount * 1.1);
			for (let i of [-1, 0, 1])
				path('M' + [i * 6 + 2.4, -3.4] + ' L' + [i * 6 - 2.4, 3.4], null, '#e0486a', 1.7);
			c.globalAlpha /= clamp(amount * 1.1) || 1;
		});
	}
}
function drawFace(m, t, S, sway) {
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
	drawBlush(P, S.blush);
	if (face > 0.02 && !S.shades) {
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
	if (S.shades) drawShades(P, S);
	drawNose(P, S);
}
function sparklePoints(x, y, r, turn) {
	let points = [];
	for (let i = 0; i < 8; i++) {
		let a = (i * pi) / 4 - pi / 2 + turn,
			d = i % 2 ? r * 0.34 : r;
		points.push([x + cos(a) * d, y + sin(a) * d]);
	}
	return points.map((point, i) => [
		point,
		between(point, points[(i + 1) % 8], 0.5),
		points[(i + 1) % 8]
	]);
}
function drawShades(P, S) {
	trace(
		[
			[
				[-9, -19],
				[0, -24],
				[9, -19]
			]
		],
		P
	);
	paint(null, ink, 4);
	for (let s of [-1, 1]) {
		let turnedAway = P([s * 44, -24])[2] < 0.4;
		if (!turnedAway) {
			trace(
				[
					[
						[s * 34, -21],
						[s * 46, -25],
						[s * 57, -22]
					]
				],
				P
			);
			paint(null, ink, 4);
		}
		trace(
			[
				[
					[s * 8, -25],
					[s * 22, -29],
					[s * 37, -25]
				],
				[
					[s * 37, -25],
					[s * 39, -5],
					[s * 23, -4]
				],
				[
					[s * 23, -4],
					[s * 7, -5],
					[s * 8, -25]
				]
			],
			P,
			true
		);
		paint('#1d2b4a', ink, 3.4);
		c.save();
		c.clip();
		let sweep = ((S.glint * 2) % 1) * 60 - 30;
		trace(
			[
				[
					[s * 22 + sweep - 4, -34],
					[s * 22 + sweep + 3, -34],
					[s * 22 + sweep - 9, 2]
				],
				[
					[s * 22 + sweep - 9, 2],
					[s * 22 + sweep - 14, 2],
					[s * 22 + sweep - 4, -34]
				]
			],
			P,
			true
		);
		paint('#8fb4ee');
		trace(
			[
				[
					[s * 13, -21],
					[s * 18, -24],
					[s * 24, -23]
				]
			],
			P
		);
		paint(null, '#cfe0ff', 3);
		c.restore();
		if (!turnedAway) {
			trace(
				[
					[
						[s * 8, -37],
						[s * 22, -44],
						[s * 35, -37]
					]
				],
				P
			);
			paint(null, ink, 3);
		}
	}
}
function drawEye(s, P, S) {
	let ex = s * 24,
		ey = -15,
		[, , z] = P([ex, ey]);
	if (z < 0.12) return;
	let lid = Math.max(S.blink, smooth(0.3, 0.55, P.pitch)),
		gx = S.gaze[0] * 3.2,
		gy = S.gaze[1] * 2.4;
	if (S.star > 0.5) {
		ring(ex, -16, 11, 13, P);
		paint('#201313', ink, 2);
		let beat = S.sparkle;
		trace(sparklePoints(ex - 1.5, -18, 7.4 + 1.6 * beat, 0.16 * beat), P, true);
		paint('#fff6b8');
		ring(ex + 4.5, -9, 2.6, 2.8, P);
		paint('white');
		ring(ex - 5.5, -10, 1.4, 1.5, P);
		paint('white');
	} else if (S.joy > 0.5 || (s > 0 && S.wink > 0.5)) {
		trace(
			[
				[
					[ex - 9, -12],
					[ex, -29],
					[ex + 9, -12]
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
					[ex, -8],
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
		ring(ex + gx - s * 2 * w, -14, 6.2 - 2.2 * w, 8.2 - 3.4 * w, P);
		paint('#201313');
		ring(ex + gx - s * 2 * w - 1.5, -17, 1.7, 1.9, P);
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
						[ex - 14, -31],
						[ex + 14, -31]
					].concat([[ex + 14, -31]]),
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
function twoTeeth(P, top, length) {
	for (let side of [-1, 1]) {
		trace(
			[
				[
					[side * 15, top],
					[side * 13, top + length * 0.9],
					[side * 10.5, top + length]
				],
				[
					[side * 10.5, top + length],
					[side * 7.5, top + length * 0.7],
					[side * 6, top + 1]
				]
			],
			P,
			true
		);
		paint('#fff9e9', ink, 1.4);
	}
}
function drawToothyGrin(P, S) {
	let g = clamp(S.teeth),
		w = lerp(14, 29, g),
		low = lerp(16, 31, g);
	const grin = [
		[
			[-w, 8],
			[0, 13],
			[w, 8]
		],
		[
			[w, 8],
			[w * 0.74, low],
			[0, low + 1]
		],
		[
			[0, low + 1],
			[-w * 0.74, low],
			[-w, 8]
		]
	];
	trace(grin, P, true);
	paint('#652526');
	c.save();
	c.clip();
	ring(0, low + 2, w * 0.62, (low - 8) * 0.34, P);
	paint('#ff8782');
	c.restore();
	twoTeeth(P, 10, 11 * g);
	trace(grin, P, true);
	paint(null, ink, 2.8);
	trace(
		[
			[
				[0, 4],
				[0, 8],
				[0, 11]
			]
		],
		P
	);
	paint(null, ink, 2.5);
	if (S.tongueOut > 0.05) {
		let drop = 13 * S.tongueOut;
		trace(
			[
				[
					[3, low - 6],
					[12, low - 4],
					[19, low - 9]
				],
				[
					[19, low - 9],
					[21, low - 2 + drop],
					[12, low - 1 + drop]
				],
				[
					[12, low - 1 + drop],
					[2, low - 1 + drop],
					[3, low - 6]
				]
			],
			P,
			true
		);
		paint('#ff8782', ink, 2.4);
		trace(
			[
				[
					[11, low - 3],
					[11, low + 2],
					[12, low - 4 + drop]
				]
			],
			P
		);
		paint(null, '#d65a63', 1.6);
	}
}
function drawMouth(P, S, visible) {
	if (visible <= 0.02) return;
	c.globalAlpha = visible;
	let open = S.mouth,
		w = 19 + 6 * clamp(open);
	if (S.teeth > 0.2) drawToothyGrin(P, S);
	else if (S.chill > 0.5) {
		let low = 17 + 8 * S.chatter;
		const jaw = [
			[
				[-18, 12],
				[-9, 7],
				[0, 11]
			],
			[
				[0, 11],
				[9, 7],
				[18, 12]
			],
			[
				[18, 12],
				[12, low + 3],
				[0, low]
			],
			[
				[0, low],
				[-12, low + 3],
				[-18, 12]
			]
		];
		trace(jaw, P, true);
		paint('#652526');
		c.save();
		c.clip();
		twoTeeth(P, 8, 9);
		c.restore();
		trace(jaw, P, true);
		paint(null, ink, 2.6);
		trace(
			[
				[
					[0, 4],
					[0, 7],
					[0, 11]
				]
			],
			P
		);
		paint(null, ink, 2.5);
	} else if (S.sip > 0.55) {
		ring(0, 17, 6.5, 6, P);
		paint('#652526', ink, 2.4);
		trace(
			[
				[
					[0, 4],
					[0, 8],
					[0, 11]
				]
			],
			P
		);
		paint(null, ink, 2.5);
	} else if (S.star > 0.5 && S.grin > 0.08) {
		let g = S.grin,
			w = lerp(12, 31, g),
			top = lerp(10, 6, g),
			low = lerp(17, 42, g);
		const grin = [
			[
				[-w, top],
				[0, top + 11 * g + 3],
				[w, top]
			],
			[
				[w, top],
				[w * 0.8, low],
				[0, low + 1]
			],
			[
				[0, low + 1],
				[-w * 0.8, low],
				[-w, top]
			]
		];
		trace(grin, P, true);
		paint('#652526');
		c.save();
		c.clip();
		ring(0, low + 1, w * 0.68, (low - top) * 0.4, P);
		paint('#ff8782');
		if (g > 0.55) twoTeeth(P, top + 3, 13);
		c.restore();
		trace(grin, P, true);
		paint(null, ink, 2.8);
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
	} else if (S.frown > 0.5) {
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
		if (open > 0.55)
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
			let drop = 15 * S.tongueOut;
			trace(
				[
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
				],
				P,
				true
			);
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
function slamState(t, slams) {
	let lift = 0,
		hit = 0,
		age = 1;
	for (let at of slams) {
		let u = t - at;
		if (u > -0.11 && u <= -0.036) lift += smooth(-0.11, -0.045, u);
		if (u > -0.036 && u < 0) lift += 1 - ((u + 0.036) / 0.036) ** 2;
		if (u >= 0 && u < 0.13) {
			age = u / 0.13;
			hit = 1 - age;
			lift += 0.16 * sin(clamp(age * 1.6) * pi);
		}
	}
	return {
		lift,
		hit,
		age
	};
}
function drawTail(m, t, S, sway) {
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
	tip[1] = Math.min(tip[1], 417);
	mid[1] = Math.min(mid[1], 400);
	if (flat > 0) {
		tip[1] = lerp(tip[1], 417, smooth(0, 0.5, flat));
		mid[1] = lerp(mid[1], 399, smooth(0, 0.5, flat));
	}
	let root = [x, y + 18];
	at(root, 0.62 * up, () => {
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
	c.ellipse(x, 426, 22 + 68 * out, 5 + 9 * out, 0, 0, TAU);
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
			424 + dy * (0.4 + out),
			r * (0.55 + 0.6 * out) * (1 - u * 0.4),
			r * (0.45 + 0.5 * out) * (1 - u * 0.4),
			'#f1e2d2',
			'#a98f79'
		);
	c.globalAlpha = clamp(fade * 1.5);
	for (let a of [-2.85, -2.35, -1.75, -1.15, -0.5])
		path(
			'M' +
				[x + cos(a) * (28 + 34 * out), 420 + sin(a) * (24 + 30 * out)] +
				' L' +
				[x + cos(a) * (46 + 52 * out), 420 + sin(a) * (40 + 48 * out)],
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
			ankle = [s * (39 + 70 * S.spread), 412 - 104 * S.air];
		let knee = [
			(base[0] + ankle[0]) / 2 + s * (9 + 22 * Math.max(0, S.tuck)),
			(base[1] + ankle[1]) / 2 - 12 * S.spread
		];
		out.push({
			s,
			base,
			knee,
			ankle
		});
	}
	return out;
}
function restFoot() {
	path('M-17 -7 Q-20 11 -13 15 Q9 20 42 13 C54 12 40 -7 16 -7 Q0 -13 -17 -7Z', paw, ink, 3);
	path('M25 13 Q24 6 18 4 M35 13 Q34 7 28 5', null, ink, 1.8);
	path('M-9 9 Q4 13 14 9', null, '#9a563c', 2.2);
}
function drawFoot(L, S) {
	at(L.ankle, -L.s * S.spread * 0.8, () => {
		c.scale(L.s, 1);
		restFoot();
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
function torsoPath(S) {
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
function armGeometry(s, S, A) {
	let shoulder = plus(
		S.chest,
		s * (31 + 5 * clamp(S.shrugLift[s < 0 ? 0 : 1] / 30)),
		12 - S.shrugLift[s < 0 ? 0 : 1]
	);
	let wrist = A.world ? A.wrist : plus(shoulder, A.wrist[0], A.wrist[1]);
	if (!A.world) wrist = [wrist[0], Math.min(wrist[1], 395)];
	let dx = wrist[0] - shoulder[0],
		dy = wrist[1] - shoulder[1],
		len = Math.hypot(dx, dy) || 1;
	let mid = between(shoulder, wrist, 0.5);
	let control = [
		mid[0] + (Math.abs(dy) / len) * A.bend * 1.35,
		mid[1] + (A.front ? 12 : 8) * clamp(1 - Math.abs(dy) / len)
	];
	if (A.elbow) control = between(control, plus(shoulder, ...A.elbow), A.reach);
	return {
		shoulder,
		wrist,
		control,
		s,
		A
	};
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
function restPaw() {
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
function drawHand(G, S) {
	let kind = G.A.hand,
		angle = kind === 'point' ? G.A.angle : handAngle(G);
	if (kind === 'jab') {
		drawJab(G, S);
		return;
	}
	if (kind === 'thumb') {
		drawThumb(G);
		return;
	}
	if (kind === 'bird') {
		drawBird(G, S);
		return;
	}
	at(G.wrist, 0, () => {
		c.scale(G.s, 1);
		c.rotate(-angle);
		if (kind === 'point') {
			path(
				'M-14 -6 Q-19 5 -13 17 L-9 20 -9 45 C-9 55 4 55 4 45 L4 24 Q14 28 13 19 Q19 11 14 -6Z',
				paw,
				null
			);
			path(
				'M-14 -6 Q-19 5 -13 17 L-9 20 -9 45 C-9 55 4 55 4 45 L4 24 Q14 28 13 19 Q19 11 14 -6',
				null,
				ink,
				2.8
			);
			path('M4 24 L3 15 M13 19 L9 14 M-9 20 L-9 14', null, ink, 1.7);
		} else if (kind === 'open') {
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
		} else restPaw();
	});
	cuff(G.wrist, [G.wrist[0] - G.control[0], G.wrist[1] - G.control[1]], 12.5);
}
function drawBird(G, S) {
	let rise = lerp(14, 46, S.finger);
	let dx = G.wrist[0] - G.control[0],
		dy = G.wrist[1] - G.control[1],
		len = Math.hypot(dx, dy) || 1,
		ux = dx / len,
		uy = dy / len;
	at(plus(G.wrist, ux * 9, uy * 9 - 3), -0.3, () => {
		c.scale(1.18, 1.18);
		path(
			'M-7 -12 L-7 ' +
				(-rise + 6) +
				' C-7 ' +
				(-rise - 5) +
				' 7 ' +
				(-rise - 5) +
				' 7 ' +
				(-rise + 6) +
				' L7 -12Z',
			paw,
			ink,
			2.8
		);
		path(
			'M-4 ' + -rise * 0.58 + ' Q0 ' + (-rise * 0.58 + 3) + ' 4 ' + -rise * 0.58,
			null,
			ink,
			1.5
		);
		path('M-3 ' + (-rise + 7) + ' L-3 ' + -rise * 0.7, null, '#b06a4a', 2.2);
		path(
			'M-17 2 C-22 -10 -17 -22 -10 -20 C-7 -24 -5 -18 -6 -12 L7 -12 C6 -21 13 -23 15 -17 C23 -18 22 -6 18 2 C17 17 -14 19 -17 2Z',
			paw,
			ink,
			2.8
		);
		path('M-9 -17 L-8 -7 M15 -15 L13 -6', null, ink, 1.7);
		path('M-15 3 Q-4 -5 8 1 Q12 7 3 8 Q-6 6 -12 11', paw, ink, 2.2);
	});
	limb(quadPoints(G.shoulder, G.control, G.wrist, 0.74, 1), ink, 31);
	limb(quadPoints(G.shoulder, G.control, G.wrist, 0.64, 1), fur, 25);
	at(G.wrist, -Math.atan2(ux, uy), () => {
		path('M-12.5 -3 L-12.5 0 L-9 7 L-5 1 L-1 9 L3 1 L8 7 L12.5 0 L12.5 -3Z', fur, null);
		path('M-14 -1 L-12.5 0 L-9 7 L-5 1 L-1 9 L3 1 L8 7 L12.5 0 L14 -1', null, ink, 1.6);
	});
}
function drawThumb(G) {
	at(G.wrist, 0.1 * G.s, () => {
		c.scale(G.s, 1);
		path('M-8 -12 C-13 -24 -11 -40 -2 -40 C7 -40 7 -28 5 -14Z', paw, ink, 2.8);
		path(
			'M-15 -2 C-18 -17 -4 -18 9 -17 C20 -17 22 -9 17 -5 C23 -2 22 6 16 8 C20 12 15 19 7 18 C-4 21 -16 14 -15 -2Z',
			paw,
			ink,
			2.8
		);
		path('M17 -5 Q9 -4 3 -6 M16 8 Q9 8 3 6', null, ink, 1.8);
		path('M-5 -34 Q-7 -28 -5 -22', null, '#b06a4a', 2.4);
	});
	cuff(G.wrist, [G.wrist[0] - G.control[0], G.wrist[1] - G.control[1]], 12.5);
}
function drawJab(G, S) {
	let g = clamp(S.aim),
		size = lerp(0.9, 1.62, g) + 0.5 * Math.max(0, S.aim - 1);
	at(plus(G.wrist, 3 * g, 2 * g), 0, () => {
		c.scale(size, size);
		path('M-17 -8 C-12 -22 14 -22 21 -9 C28 4 22 22 6 25 C-12 28 -24 14 -17 -8Z', paw, ink, 2.2);
		for (let [x, y, r] of [
			[14, -6, -0.25],
			[15, 6, 0],
			[10, 17, 0.35]
		])
			at([x, y], r, () => {
				path('M-9 -6 H4 C13 -6 13 6 4 6 H-9Z', '#8a4a33', ink, 1.9);
				path('M3 -3 Q8 -3 8 1', null, '#c98a66', 1.5);
			});
		path('M2 2 L-7 -6', null, ink, 25);
		path('M2 2 L-7 -6', null, '#8a4a33', 21);
		oval(-7, -6, 12.5, 12.5, '#a55f41', ink);
		oval(-8, -7, 7.5, 7.5, '#d49470');
		path('M-12 -9 Q-10 -13 -6 -12', null, '#ffe0c4', 2.4);
		path('M-18 8 Q-12 3 -3 11 Q9 14 8 21 Q4 28 -7 23 Q-17 19 -18 8Z', '#8a4a33', ink, 2.1);
	});
}
function softArm(a, b, d) {
	let left = [],
		right = [];
	for (let i = 0; i <= 30; i++) {
		let u = i / 30,
			p = curvePoint(a, b, d, u),
			n = curvePoint(a, b, d, Math.min(1, u + 0.01)),
			m = curvePoint(a, b, d, Math.max(0, u - 0.01));
		let dx = n[0] - m[0],
			dy = n[1] - m[1],
			len = Math.hypot(dx, dy) || 1,
			half = 12.5 * smooth(-0.12, 0.34, u);
		left.push([p[0] - (dy / len) * half, p[1] + (dx / len) * half]);
		right.push([p[0] + (dy / len) * half, p[1] - (dx / len) * half]);
	}
	path('M' + left.join(' L') + ' L' + right.slice().reverse().join(' L') + 'Z', fur, null);
	for (let edge of [left, right])
		for (let i = 1; i <= 30; i++) {
			let u = i / 30;
			if (u > 0.3)
				path('M' + edge[i - 1] + ' L' + edge[i], null, ink, 3 * smooth(0.3, 0.6, u) + 0.01);
		}
}
function drawArm(G) {
	if (G.soft) {
		softArm(G.shoulder, G.control, G.wrist);
		return;
	}
	if (G.A.front) {
		taperedEdges(G.shoulder, G.control, G.wrist, 12.5, 0.26);
		limb(quadPoints(G.shoulder, G.control, G.wrist, 0.12, 1), fur, 25);
	}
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
function bill(X, Y, R, flip = 1) {
	at([X, Y], R, () => {
		c.scale(1, flip);
		path('M-41 -19 H41 V19 H-41Z', '#8ddda0', '#235844', 2.5);
		path('M-34 -13 H34 V13 H-34Z', null, '#368962', 2);
		oval(0, 0, 10, 12, '#388c5b');
		for (let k of [-1, 1]) oval(k * 24, 0, 3, 3, '#368962');
	});
}
function gripHand(x, y, side, turn, squeeze) {
	at([x, y], turn, () => {
		for (let k of [-1, 1])
			path(
				'M' + [k * 17 - 8, 24] + ' Q' + [k * 17, 31 + 4 * squeeze] + ' ' + [k * 17 + 8, 24],
				null,
				'#c9601c',
				2.4
			);
		path('M-19 -420 H19 L18 -46 H-18Z', '#3f6fa8', ink, 2.6);
		path('M-11 -410 L-10 -58', null, '#6f9fd0', 4);
		path('M-20 -50 H20 V-36 H-20Z', '#fff9e9', ink, 2.4);
		c.translate(0, -36);
		c.scale(1.18, 1.18 + 0.08 * squeeze);
		c.translate(0, 36);
		let hand = 'M-16 -36 L-18 -14 Q-22 8 -11 9 Q-6 19 1 9 Q7 19 11 8 Q22 7 19 -13 L16 -36Z';
		path(hand, '#ffcbab', null);
		c.save();
		c.clip(new Path2D(hand));
		path('M17 -38 Q10 -12 18 14 L30 14 L30 -38Z', '#f2ad8e', null);
		c.restore();
		path(hand, null, '#884d37', 2.4);
		path('M-9 8 Q-8 -2 -8 -8 M2 9 Q2 -1 2 -9 M11 8 Q11 0 10 -6', null, '#a56449', 2);
		path('M-11 -29 Q-13 -20 -12 -11', null, '#fff0e4', 4);
	});
}
function drawCash(t, S, sway) {
	let q = t * TAU,
		[x, y] = S.hip;
	for (let i = 0; i < 9; i++)
		bill(
			-174 + i * 23 + sin(i) * 8,
			382 + 17 * sin(i * 4) - 5 * Math.max(0, sin(q * 3 + i * 1.7)),
			0.7 * cos(i * 2) + 0.07 * sin(q * 3 + i)
		);
	for (let i = 0; i < 3; i++) {
		let u = (t + i / 3) % 1,
			phase = u * TAU * 2 + i,
			fx = -185 + i * 74 + 22 * sin(phase),
			fy = lerp(60, 350, u) + 7 * cos(phase * 2);
		c.globalAlpha = clamp(Math.min(u * 6, (1 - u) * 5));
		bill(fx, fy, 0.45 * cos(phase), 0.35 + 0.65 * Math.abs(cos(phase)));
		c.globalAlpha = 1;
	}
	let wag = S.tailSwish * 30;
	path(
		'M' +
			[x + 14, y - 24] +
			' C' +
			[x + 92, y - 70] +
			' ' +
			[x + 105 + wag, y - 132] +
			' ' +
			[x + 70 + wag * 1.5, y - 142] +
			' C' +
			[x + 132 + wag, y - 130] +
			' ' +
			[x + 146, y - 20] +
			' ' +
			[x + 38, y + 36] +
			'Z',
		fur
	);
	for (let s of [-1, 1]) {
		let foot = [x + 48 + s * 21, y + 22 + s * 13 + 7 * sin(q * 3 + s * 1.6)];
		path('M' + [x + 22, y + 8] + ' Q' + [x + 48, y + 30] + ' ' + foot, null, ink, 31);
		path('M' + [x + 22, y + 8] + ' Q' + [x + 48, y + 30] + ' ' + foot, null, fur, 25);
		at(foot, -0.5 + 0.2 * sin(q * 3 + s), () => {
			path('M-10 -12 Q14 -17 24 -4 Q31 8 17 12 Q-2 17 -12 8Z', paw);
			path('M20 9 Q18 2 12 1 M25 2 Q21 -4 16 -4', null, ink, 1.7);
		});
	}
	let breathe = 3 * sin(q * 2);
	path(
		'M-126 306 C-100 270 ' +
			[x - 78, y - 66 - breathe] +
			' ' +
			[x - 4, y - 50] +
			' C' +
			[x + 68, y - 36] +
			' ' +
			[x + 52, y + 44] +
			' ' +
			[x - 24, y + 68] +
			' C -20 392 -96 394 -126 306Z',
		fur
	);
	bill(-98 + 14 * S.tug, 356, 0.24 + 0.05 * sin(q * 3));
	bill(-70 + 14 * S.tug, 362, -0.34 - 0.05 * sin(q * 3));
	const wraps = [-1, 1].map((s) => ({
		s,
		from: [s * 30, 4],
		bend: [s * 112, 40 + 3 * s * S.knead],
		to: [s * 17, 52 + 3 * s * S.knead]
	}));
	at(S.head, S.tilt, () => {
		for (let { from, bend, to } of wraps) {
			let d = quadPoints(from, bend, to, 0, 1);
			limb(d, ink, 31);
			limb(d, fur, 25);
		}
		drawFace(8, t, S, sway);
		for (let { s, from, bend, to } of wraps) {
			taperedEdges(from, bend, to, 12.5, 0.54);
			limb(quadPoints(from, bend, to, 0.36, 1), fur, 25);
			drawHand(
				{
					wrist: to,
					control: bend,
					s,
					A: {
						hand: 'rest',
						angle: -1.45
					}
				},
				S
			);
		}
	});
	for (let [dx, dy, turn, i] of [
		[-86, -24, -0.46, -1],
		[38, 5, 1.24, 1]
	]) {
		let press = S.knead * i,
			yank = 7 * S.tug + 3 * press;
		gripHand(
			x + dx + sin(turn) * yank,
			y + dy - cos(turn) * yank,
			i,
			turn + 0.04 * press,
			clamp(0.5 + 0.5 * press + 0.4 * S.tug)
		);
	}
	for (let i = 0; i < 3; i++) {
		let u = (t * 2 + i * 0.34) % 1;
		c.globalAlpha = sin(u * pi);
		at(
			[-170 + i * 14 + 8 * sin(u * TAU), 300 - 62 * u - i * 12],
			-0.2 + 0.4 * sin(u * TAU + i),
			() => {
				c.scale(0.6 + 0.3 * u, 0.6 + 0.3 * u);
				path('M0 8 C-20 -5 -9 -18 0 -7 C9 -18 20 -5 0 8Z', '#ff6b6b', ink, 2.2);
			}
		);
		c.globalAlpha = 1;
	}
}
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
		blush: 0,
		star: 0,
		grin: 0,
		wink: 0,
		finger: 0,
		tongueOut: 0,
		teeth: 0,
		chill: 0,
		chatter: 0,
		shades: 0,
		sip: 0,
		hatNudge: 0,
		slams: []
	};
}
const sea = '#45bcee';
const seaDeep = '#3795c2';
const seaLine = '#2474a3';
const foam = '#93e2ff';
function stage() {
	c.translate(0, 190);
	c.scale(0.6, 0.6);
	c.translate(-450, -460);
}
function solid(d, fill, width = 7, stroke = ink) {
	path(d, fill, stroke, width);
}
function inside(d, paintInside) {
	c.save();
	c.clip(new Path2D(d));
	paintInside();
	c.restore();
}
function volume(d, fill, details) {
	path(d, fill, null);
	if (details) inside(d, details);
	path(d, null, ink, 7);
}
function tube(d, width, color = fur) {
	path(d, null, ink, width + 13);
	path(d, null, color, width);
}
function polygon(points, fill, width = 7, stroke = ink) {
	path('M' + points.join(' L') + 'Z', fill, stroke, width);
}
function limbEnd(wrist, from, width, paws) {
	at(wrist, Math.atan2(wrist[1] - from[1], wrist[0] - from[0]) - pi / 2, () => {
		c.save();
		paws();
		c.restore();
		let h = width / 2,
			reach = h * 0.85;
		path(
			'M' +
				[-h, -reach] +
				' L' +
				[-h, -3] +
				' L' +
				[-h * 0.55, 11] +
				' L' +
				[-h * 0.28, -1] +
				' L0 14 L' +
				[h * 0.3, -1] +
				' L' +
				[h * 0.6, 11] +
				' L' +
				[h, -3] +
				' L' +
				[h, -reach] +
				'Z',
			fur,
			null
		);
		for (let side of [-1, 1])
			path('M' + [side * (h + 3.25), -reach] + ' L' + [side * (h + 3.25), 3], null, ink, 6.5);
	});
}
function handEnd(wrist, from, width, size = 1) {
	limbEnd(wrist, from, width, () => {
		c.scale(2.3 * size, 2.3 * size);
		restPaw();
	});
}
function solePaw(position, angle, size) {
	at(position, angle, () => {
		c.scale(size, size);
		path(
			'M-30 44 C-52 20 -50 -14 -38 -30 C-48 -54 -20 -68 -12 -46 C-10 -72 20 -72 20 -46 C32 -66 56 -48 42 -28 C56 -8 50 24 30 44 C14 58 -14 58 -30 44Z',
			paw,
			ink,
			7
		);
		c.beginPath();
		c.ellipse(0, 18, 27, 23, 0, 0, TAU);
		paint('#b8765a');
		for (let [x, y, r] of [
			[-27, -30, 10],
			[-4, -45, 11],
			[23, -40, 10],
			[40, -14, 0]
		])
			if (r) {
				c.beginPath();
				c.ellipse(x, y, r, r * 1.15, x * 0.012, 0, TAU);
				paint('#b8765a');
			}
		path('M-14 10 Q-8 2 2 2', null, '#d79a7e', 6);
	});
}
function mascotHead(center, tilt, size, t, wob, face) {
	let S = Object.assign(basePose(t), face);
	S.glint = t;
	at(center, tilt, () => {
		c.scale(size, size);
		drawFace(0, t, S, {
			ear: 0.06 * wob,
			tuft: 0.1 * wob,
			whisker: 2 * wob
		});
	});
	let [mx, my] = projector(S.yaw * 0.62, S.pitch)([0, 17]),
		x = mx * size,
		y = my * size,
		ca = cos(tilt),
		sa = sin(tilt);
	return [center[0] + x * ca - y * sa, center[1] + x * sa + y * ca];
}
function lobes(parts) {
	const shapes = parts.map(([shape, width]) => {
		if (width) return [new Path2D(shape), width];
		let p = new Path2D();
		p.ellipse(...shape, 0, TAU);
		return [p, 0];
	});
	c.strokeStyle = ink;
	for (let [p, width] of shapes) {
		c.lineWidth = width ? width + 13 : 13;
		c.stroke(p);
	}
	c.strokeStyle = c.fillStyle = fur;
	for (let [p, width] of shapes)
		if (width) {
			c.lineWidth = width;
			c.stroke(p);
		} else c.fill(p);
}
function plantedFoot(ankle, from, width, tilt, size, side) {
	at(ankle, tilt, () => {
		c.translate(0, 9);
		c.scale(side * 2.2 * size, 2.2 * size);
		restFoot();
	});
	limbEnd(ankle, from, width, () => {});
}
const grain = (i, salt) => {
	let v = sin(i * 127.1 + salt * 311.7) * 43758.5453;
	return v - Math.floor(v);
};
function wake(t, lanes) {
	for (let [from, to, reach, count, cycles, seed, angle = -0.33] of lanes)
		for (let i = 0; i < count; i++) {
			let u = (t * cycles + grain(i, seed)) % 1,
				start = between(from, to, grain(i, seed + 1)),
				lean = angle + (grain(i, seed + 2) - 0.5) * 0.1;
			let dx = cos(lean),
				dy = sin(lean),
				far = reach * u * (0.7 + 0.3 * grain(i, seed + 3)),
				long = lerp(36, 96, grain(i, seed + 4)) * sin(u * pi);
			let head = [start[0] + dx * far, start[1] + dy * far],
				d = 'M' + [head[0] - dx * long, head[1] - dy * long] + ' L' + head;
			c.globalAlpha = smooth(0, 0.1, u) * (1 - smooth(0.65, 1, u));
			path(d, null, seaLine, i % 3 ? 10 : 14);
			path(d, null, ['#ffffff', foam, sea][i % 3], i % 3 ? 4.5 : 8);
		}
	c.globalAlpha = 1;
}
function waterDash(x, y, length) {
	path(
		'M' + [x - length, y] + ' q' + [length * 0.5, -11] + ' ' + [length, 0] + ' t' + [length, 0],
		null,
		seaLine,
		11
	);
	path(
		'M' +
			[x - length + 4, y + 10] +
			' q' +
			[length * 0.5, -11] +
			' ' +
			[length, 0] +
			' t' +
			[length - 8, 0],
		null,
		foam,
		9
	);
}
const SEAL =
	'M12 2.9L14.045 4.369 16.55 4.119 17.586 6.414 19.881 7.45 19.631 9.955 21.1 12 19.631 14.045 19.881 16.55 17.586 17.586 16.55 19.881 14.045 19.631 12 21.1 9.955 19.631 7.45 19.881 6.414 17.586 4.119 16.55 4.369 14.045 2.9 12 4.369 9.955 4.119 7.45 6.414 6.414 7.45 4.119 9.955 4.369Z';
function badge(center, across, down, radius, t) {
	c.save();
	c.transform(...across, ...down, ...center);
	c.scale(radius / 9.1, radius / 9.1);
	c.translate(-12, -12);
	const seal = new Path2D(SEAL);
	let silver = c.createLinearGradient(5, 3, 19, 21);
	silver.addColorStop(0, '#ffffff');
	silver.addColorStop(0.55, '#eef1f5');
	silver.addColorStop(1, '#d9dee6');
	c.fillStyle = silver;
	c.fill(seal);
	c.save();
	c.clip(seal);
	path(
		'M' + [-6 + 36 * smooth(0, 0.34, (t * 2) % 1), 1] + ' l3.4 0 l-9 22 l-3.4 0Z',
		'#ffffff',
		null
	);
	c.restore();
	c.translate(12, 12);
	c.scale(1.45, 1.45);
	c.translate(-12, -12);
	c.lineCap = 'butt';
	c.lineJoin = 'miter';
	path('M8.7 12.1l2.2 2.2 4.4-4.6', null, '#aeb2b9', 1.5);
	c.restore();
}
const coatColor = '#8a5638';
const coatShade = '#9c6644';
const coatTuft = '#b98260';
const trim = '#f4e2c8';
function fluff(points, radius, color) {
	const puffs = [];
	for (let i = 1; i < points.length; i++) {
		let a = points[i - 1],
			b = points[i],
			steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (radius * 0.95)));
		for (let k = 0; k <= steps; k++) puffs.push(between(a, b, k / steps));
	}
	c.strokeStyle = ink;
	c.lineWidth = 5.6;
	for (let [x, y] of puffs) {
		c.beginPath();
		c.arc(x, y, radius, 0, TAU);
		c.stroke();
	}
	c.fillStyle = color;
	for (let [x, y] of puffs) {
		c.beginPath();
		c.arc(x, y, radius, 0, TAU);
		c.fill();
	}
}
function furTuft(x, y, lean = 0) {
	path(
		'M' +
			[x - 7, y - 3] +
			' Q' +
			[x - 3 + lean, y + 7] +
			' ' +
			[x, y + 1] +
			' Q' +
			[x + 3 + lean, y + 8] +
			' ' +
			[x + 7, y - 3],
		null,
		coatTuft,
		2.6
	);
}
function drawCoat(S, sway) {
	let [x, y] = S.hip,
		[a, h] = S.chest,
		flap = sway.tail * 0.12;
	const left = [
		[a - 34, h - 30],
		[a - 49, h - 4],
		[x - 55, h + 44],
		[x - 60, y - 14],
		[x - 66 + flap, y + 26]
	];
	const right = left
		.map(([px, py], i) => [(i < 2 ? a : x) * 2 - px + (i === 4 ? flap * 2 : 0), py])
		.reverse();
	const rim = [
		...left,
		[x - 32 + flap, y + 33],
		[x + flap, y + 35],
		[x + 32 + flap, y + 33],
		...right
	];
	fluff(rim, 10, coatColor);
	path('M' + rim.join(' L') + 'Z', coatColor, null);
	for (let row = 0; row < 5; row++)
		for (let col = -2; col <= 2; col++) {
			let px = lerp(a, x, row / 4) + col * (17 + row * 2.5) + (row % 2) * 8,
				py = lerp(h - 4, y + 20, row / 4);
			if (Math.abs(col) <= 1 + row * 0.3) furTuft(px, py, flap * 0.3);
		}
	path('M' + [a, h - 16] + ' Q' + [a + 3, h + 52] + ' ' + [x + flap * 0.5, y + 40], null, ink, 3);
	for (let k of [0.5, 0.72, 0.94]) {
		let [bx, by] = between([a + 9, h - 10], [x + 9 + flap * 0.5, y + 30], k);
		oval(bx, by, 4.6, 4.6, '#ffcc4d', ink);
	}
}
function coatSleeve(G) {
	const along = [];
	for (let i = 0; i <= 6; i++)
		along.push(curvePoint(G.shoulder, G.control, G.wrist, (i / 6) * 0.86));
	fluff(along, 16, coatShade);
	for (let i of [2, 4]) furTuft(...along[i]);
}
function coatPaw(G) {
	let heading = Math.atan2(G.wrist[0] - G.control[0], G.wrist[1] - G.control[1]);
	let cuffAt = curvePoint(G.shoulder, G.control, G.wrist, 0.86),
		across = [cos(heading) * 11, -sin(heading) * 11];
	at(G.wrist, -heading, restPaw);
	fluff([plus(cuffAt, ...across), plus(cuffAt, -across[0], -across[1])], 9, trim);
}
function coatCollar(S) {
	let [u, v] = S.head,
		drop = 43 * S.sy;
	fluff(
		[
			[u - 50, v + drop - 4],
			[u - 30, v + drop + 12],
			[u, v + drop + 19],
			[u + 30, v + drop + 12],
			[u + 50, v + drop - 4]
		],
		13,
		trim
	);
}
function earMuffs(S, sway) {
	let yaw = S.yaw * 0.62,
		y = -3 - 19 * cos(S.pitch) - 14 * sin(S.pitch);
	const ears = [-1, 1].map((s) => [s * 68 * cos(yaw) - 12 * sin(yaw), y + 5 + s * sway.ear * 6]);
	let band =
		'M' +
		ears[0] +
		' C' +
		[ears[0][0] - 4, y - 80] +
		' ' +
		[ears[1][0] + 4, y - 80] +
		' ' +
		ears[1];
	path(band, null, ink, 12);
	path(band, null, '#c93a49', 7);
	for (let [x, ey] of ears) {
		const puff = [];
		for (let i = 0; i <= 8; i++) {
			let a = (i / 8) * TAU;
			puff.push([x + cos(a) * 8, ey + sin(a) * 11]);
		}
		fluff(puff, 8, '#e8505b');
		oval(x, ey, 10, 13, '#e8505b');
		oval(x - 3, ey - 4, 5, 6, '#f2808a');
	}
}
function frostBreath(t, S) {
	let [u, v] = S.head,
		side = S.yaw > 0.15 ? 1 : -1;
	for (let from of [0.04, 0.3, 0.68]) {
		let age = (t - from) / 0.24;
		if (age <= 0 || age >= 1) continue;
		let reach = 1 - (1 - age) ** 2;
		c.globalAlpha = sin(age * pi) * 0.95;
		for (let [dx, dy, r] of [
			[0, 0, 10],
			[13, -6, 8],
			[22, 3, 6]
		]) {
			c.beginPath();
			c.arc(
				u + side * (46 + 54 * reach + dx * reach),
				v + 18 - 18 * reach + dy * reach,
				r * (0.4 + reach),
				0,
				TAU
			);
			paint('#e6f6ff', '#8fc3e6', 2);
		}
	}
	c.globalAlpha = 1;
}
function snowfall(t, near) {
	let count = near ? 16 : 30,
		seed = near ? 21 : 44;
	for (let i = 0; i < count; i++) {
		let u = (t + grain(i, seed)) % 1,
			x = -270 + grain(i, seed + 1) * 500 + 40 * u,
			y = -80 + u * 512;
		let r = near ? lerp(3.5, 6, grain(i, seed + 2)) : lerp(2, 3.5, grain(i, seed + 2));
		c.globalAlpha = smooth(0, 0.06, u) * (1 - smooth(0.9, 1, u));
		if (near && i % 3 === 0)
			at([x, y], u * TAU + i, () => {
				for (let k = 0; k < 3; k++) {
					let a = (k * pi) / 3;
					path(
						'M' + [cos(a) * -9, sin(a) * -9] + ' L' + [cos(a) * 9, sin(a) * 9],
						null,
						'#7fb8e0',
						2.6
					);
				}
			});
		else {
			c.beginPath();
			c.arc(x, y, r, 0, TAU);
			paint('#eaf7ff', '#8fc3e6', 1.6);
		}
	}
	c.globalAlpha = 1;
}
function aussie(P, t, K) {
	let tap = K(0, 0, 0.06, 0, 0.2, 1.06, 0.25, 1, 0.48, 1, 0.62, 0, 1, 0),
		touch = clamp(tap);
	let thumb = K(0, 0, 0.34, 0, 0.4, -0.12, 0.5, 1.14, 0.56, 1, 0.82, 1, 0.93, 0, 1, 0),
		show = clamp(thumb);
	let nudge = K(0, 0, 0.22, 0, 0.29, 1, 0.36, -0.2, 0.42, 0, 1, 0);
	P.arms[0] = {
		wrist: [lerp(-24, -37, touch), lerp(93, -108 - 9 * nudge, tap)],
		bend: lerp(-13, -46, touch),
		angle: lerp(0.12, 2.75, touch),
		elbow: [-60, -14],
		front: touch > 0.35,
		overHead: touch > 0.6,
		hand: 'rest',
		reach: touch
	};
	P.arms[1] = {
		wrist: [lerp(24, 62, show), lerp(93, 18, thumb)],
		bend: lerp(13, 30, show),
		angle: lerp(0.12, 1.9, show),
		elbow: [40, 60],
		front: true,
		hand: show > 0.45 ? 'thumb' : 'rest',
		reach: show
	};
	P.shrugLift = [16 * tap, 13 * thumb];
	P.hatNudge = nudge;
	P.pitch = K(0, 0, 0.12, -0.1, 0.28, 0.34, 0.38, -0.14, 0.46, 0, 0.54, 0.2, 0.62, 0, 1, 0);
	P.tilt += -0.1 * touch + 0.13 * show;
	P.lean += -7 * touch + 9 * thumb;
	P.hip[0] += -6 * touch + 9 * show;
	P.yaw = K(0, 0, 0.14, -0.25, 0.34, -0.1, 0.5, 0.2, 0.8, 0.12, 0.92, 0, 1, 0);
	P.wink = K(0, 0, 0.54, 0, 0.57, 1, 0.72, 1, 0.75, 0, 1, 0);
	P.mouth = K(0, 0, 0.4, 0, 0.52, 0.85, 0.74, 0.7, 0.9, 0, 1, 0);
	P.brow = [5 * touch, 3 * show + 3 * P.wink];
	P.blink = Math.max(blinkAt(t, 0.08), blinkAt(t, 0.9));
	P.sy = 1 + K(0, 0, 0.08, -0.035, 0.2, 0.02, 0.4, -0.04, 0.52, 0.05, 0.62, 0, 1, 0);
	P.slams = [0.665];
}
function cashHug(P, t) {
	let q = t * TAU,
		knead = sin(q * 3),
		nuzzle = sin(q * 2);
	let tug = spline(
		t,
		0,
		0,
		0.1,
		0,
		0.26,
		1,
		0.36,
		0.5,
		0.52,
		1,
		0.68,
		0.35,
		0.8,
		0.7,
		0.95,
		0,
		1,
		0
	);
	P.tug = tug;
	P.knead = knead;
	P.hip = [72 + 22 * tug, 240 - 30 * tug];
	P.chest = [-40 + 20 * tug, 310 - 8 * tug];
	P.head = [-98 + 16 * tug + 4 * nuzzle, 298 + 6 * tug + 5 * Math.abs(nuzzle)];
	P.tilt = 0.1 + 0.17 * nuzzle + 0.08 * tug;
	P.pitch = 0.12 * sin(q * 4);
	P.yaw = 0.22 * nuzzle;
	P.joy = 1;
	P.mouth = 0.45 * pulse(t, 0.45, 0.2);
	P.tailSwish = sin(q * 4);
}
function cold(P, t, K) {
	let surge = K(0, 0.45, 0.18, 0.55, 0.34, 0.5, 0.46, 0.9, 0.62, 0.8, 0.74, 0.4, 1, 0.45),
		tremble = sin(t * TAU * 18) * surge * 0.55;
	let brr = clamp(K(0, 0, 0.4, 0, 0.46, 1, 0.62, 1, 0.7, 0, 1, 0));
	[-1, 1].forEach((s, i) => {
		P.arms[i] = {
			wrist: [-s * (62 + 4 * brr) + 1.8 * tremble, s < 0 ? 34 : 66],
			bend: s * 36,
			angle: -s * 1.4,
			elbow: [s * 28, s < 0 ? 60 : 80],
			front: true,
			hand: 'rest',
			reach: 1
		};
		P.shrugLift[i] = 19 + 7 * brr + 2 * tremble * s;
	});
	P.rise += 9 + 7 * brr;
	P.headY += 11 + 9 * brr + 1.2 * tremble;
	P.headX += 1.6 * tremble;
	P.tilt += 0.03 * tremble - 0.05 * brr;
	P.pitch = 0.06 + 0.12 * brr;
	P.yaw = K(0, 0, 0.14, -0.4, 0.3, -0.4, 0.4, 0, 0.74, 0, 0.82, 0.4, 0.92, 0.4, 1, 0);
	P.chill = 1;
	P.chatter = 0.5 + 0.35 * sin(t * TAU * 12);
	P.browTilt = -0.6;
	P.brow = [5 + 3 * brr, 5 + 3 * brr];
	P.gaze = [0, -0.4];
	P.blink = Math.max(brr > 0.5 ? 1 : 0, blinkAt(t, 0.1), blinkAt(t, 0.88));
	P.shake = 1.5 * tremble;
	P.sy = 1 - 0.03 * brr + 0.006 * tremble;
	P.tailLift = -4;
	P.tailSwish = 4 * tremble;
}
function doubleBird(P, t, K) {
	let out = K(0, 0, 0.08, 0, 0.14, -0.16, 0.27, 1.12, 0.33, 1, 0.8, 1, 0.92, 0, 1, 0),
		g = clamp(out);
	let pop = K(0, 0, 0.25, 0, 0.34, 1.2, 0.39, 1, 0.8, 1, 0.86, 0, 1, 0);
	let jab = pulse(t, 0.46, 0.11) + pulse(t, 0.61, 0.11);
	P.arms[0] = {
		wrist: [lerp(-24, -98, out) - 12 * jab, lerp(93, -6, out)],
		bend: lerp(-13, -18, g),
		angle: 0.12,
		elbow: [-52, 34],
		front: g > 0.08,
		hand: g > 0.5 ? 'bird' : 'rest',
		reach: g
	};
	P.arms[1] = {
		wrist: [lerp(24, -102, out) - 12 * jab, lerp(93, 42, out)],
		bend: lerp(13, 8, g),
		angle: 0.12,
		elbow: [-30, 70],
		front: g > 0.08,
		hand: g > 0.5 ? 'bird' : 'rest',
		reach: g
	};
	P.shrugLift = [13 * out + 5 * jab, 7 * out + 4 * jab];
	P.finger = pop;
	P.hip[0] += 15 * out - 5 * jab;
	P.lean += -4 * out - 9 * jab;
	P.headX += -6 * out - 5 * jab;
	P.yaw = K(0, 0, 0.1, 0.3, 0.24, -0.6, 0.8, -0.54, 0.92, 0, 1, 0);
	P.gaze = [K(0, 0, 0.1, 0, 0.15, -1, 0.8, -1, 0.88, 0, 1, 0), 0];
	P.tilt += K(0, 0, 0.14, 0.08, 0.3, -0.14, 0.8, -0.12, 0.92, 0, 1, 0) - 0.06 * jab;
	P.pitch = K(0, 0, 0.12, 0.24, 0.28, -0.12, 0.46, 0, 0.52, 0.14, 0.8, -0.06, 0.92, 0, 1, 0);
	P.lid = 0.46 * K(0, 0, 0.16, 0, 0.28, 1, 0.8, 1, 0.9, 0, 1, 0);
	P.brow = [-2 * g, 7 * g];
	P.tongueOut = K(0, 0, 0.38, 0, 0.44, 1.15, 0.5, 1, 0.76, 1, 0.81, 0, 1, 0);
	P.teeth = K(0, 0, 0.2, 0, 0.29, 1.1, 0.34, 1, 0.8, 1, 0.88, 0, 1, 0);
	P.blink = Math.max(blinkAt(t, 0.1), blinkAt(t, 0.86));
	P.sy = 1 + K(0, 0, 0.12, -0.05, 0.28, 0.05, 0.36, 0, 1, 0) + 0.02 * jab;
	P.tailSwish = 18 * sin(t * TAU * 4) * g;
}
function hatTip(P, t, K) {
	let reach = K(0, 0, 0.06, 0, 0.2, 1, 0.72, 1, 0.86, 0, 1, 0);
	let lift = K(0, 0, 0.22, 0, 0.32, 1.12, 0.38, 1, 0.58, 1, 0.68, -0.08, 0.74, 0, 1, 0);
	let bow = K(0, 0, 0.2, -0.12, 0.38, 1.06, 0.44, 1, 0.54, 1, 0.66, -0.09, 0.76, 0, 1, 0);
	P.hatLift = lift;
	P.reach = reach;
	P.pitch = 0.82 * bow;
	P.headY += 34 * bow;
	P.headX -= 20 * bow;
	P.rise += 18 * bow;
	P.lean -= 18 * bow;
	P.tilt -= 0.2 * bow;
	P.yaw = -0.2 * bow;
	P.hip[0] += 8 * bow;
	P.joy = K(0, 0, 0.3, 0, 0.34, 1, 0.6, 1, 0.63, 0, 0.8, 0, 0.82, 1, 0.9, 1, 0.92, 0, 1, 0);
	P.blink = blinkAt(t, 0.1);
	P.brow = [3 * lift, 3 * lift];
	P.mouth = K(0, 0, 0.68, 0, 0.76, 0.7, 0.86, 0.5, 0.93, 0, 1, 0);
	P.arms[1] = {
		wrist: [76 - 12 * bow, 316 + 10 * bow],
		bend: 16,
		angle: 0.1,
		front: false,
		world: true,
		hand: 'grip'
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
function joy(P, t, K) {
	let gather = K(0, 0, 0.07, 0, 0.15, 1, 0.19, 0.8, 0.25, -0.15, 0.34, 0, 1, 0);
	let clasp = K(0, 0, 0.08, 0, 0.24, 1.08, 0.3, 1, 0.82, 1, 0.94, 0, 1, 0),
		g = clamp(clasp);
	let hop = ballistic(t, 0.585, 0.685) + ballistic(t, 0.715, 0.815);
	let land = pulse(t, 0.682, 0.045) + pulse(t, 0.812, 0.045);
	P.air = 0.14 * hop;
	let hope = sin(t * TAU * 9) * g * (1 - smooth(0.52, 0.62, t));
	[-1, 1].forEach((s, i) => {
		P.arms[i] = {
			wrist: [lerp(s * 24, -s * 21, clasp), lerp(93, 34, clasp) - 5 * hop + 1.6 * hope],
			bend: s * lerp(13, 30, g),
			angle: lerp(0.12, -2.35, g),
			elbow: [s * 30, 50 - 5 * hop],
			front: g > 0.4,
			hand: 'rest',
			reach: g
		};
		P.shrugLift[i] = 13 * g + 9 * hop + 1.5 * hope;
	});
	P.rise += 14 * Math.max(0, gather) - 3 * g - 5 * hop;
	P.headY += 8 * Math.max(0, gather) + 5 * g * (1 - smooth(0.5, 0.66, t)) - 5 * hop;
	P.hip[1] += 8 * Math.max(0, gather) - 14 * hop + 6 * land;
	P.sy = 1 + K(0, 0, 0.07, 0, 0.15, -0.06, 0.26, 0.05, 0.34, 0, 1, 0) + 0.04 * hop - 0.07 * land;
	P.pitch = K(0, 0, 0.15, 0.24, 0.28, -0.18, 0.5, -0.2, 0.64, -0.1, 0.78, -0.1, 0.9, 0.08, 1, 0);
	P.tilt += 0.14 * K(0, 0, 0.22, 0, 0.34, 1, 0.5, 1, 0.62, -0.8, 0.74, 0.6, 0.86, 0, 1, 0);
	P.star = K(0, 0, 0.17, 0, 0.2, 1, 0.84, 1, 0.87, 0, 1, 0);
	P.grin = K(
		0,
		0,
		0.24,
		0,
		0.34,
		0.2,
		0.5,
		0.36,
		0.62,
		1.1,
		0.68,
		0.96,
		0.74,
		1,
		0.82,
		1,
		0.92,
		0,
		1,
		0
	);
	P.blush = K(0, 0, 0.16, 0, 0.34, 0.7, 0.62, 1, 0.82, 1, 0.93, 0, 1, 0);
	P.brow = [8 * g, 8 * g];
	P.browTilt = 0.28 * g * (1 - smooth(0.5, 0.62, t));
	P.blink = Math.max(blinkAt(t, 0.165), blinkAt(t, 0.835));
	P.tailSwish = 8 * sin(t * TAU * 5) * g + 22 * sin(t * TAU * 8) * smooth(0.55, 0.65, t) * g;
	P.tailLift = 12 * g;
}
function jump(P, t, K) {
	let air = ballistic(t, 0.3, 0.52);
	let crouch = K(
		0,
		0,
		0.08,
		0,
		0.22,
		1,
		0.27,
		1,
		0.31,
		-0.2,
		0.4,
		0,
		0.5,
		-0.12,
		0.545,
		1,
		0.63,
		-0.16,
		0.71,
		0.08,
		0.8,
		0,
		1,
		0
	);
	let spread = K(0, 0, 0.3, 0, 0.38, 1, 0.44, 1, 0.5, 0.12, 0.52, 0, 1, 0);
	P.air = air;
	P.spread = spread;
	P.tuck = crouch;
	P.hip[1] += -104 * air + 24 * Math.max(0, crouch) - 5 * Math.max(0, -crouch);
	P.rise += 26 * crouch;
	P.headY += 10 * crouch;
	P.sy =
		1 +
		K(
			0,
			0,
			0.08,
			0,
			0.22,
			-0.15,
			0.27,
			-0.16,
			0.315,
			0.17,
			0.37,
			0.04,
			0.41,
			0,
			0.46,
			0.04,
			0.515,
			0.12,
			0.545,
			-0.2,
			0.63,
			0.09,
			0.71,
			-0.035,
			0.8,
			0,
			1,
			0
		);
	P.pitch = K(
		0,
		0,
		0.22,
		0.38,
		0.32,
		-0.35,
		0.42,
		-0.18,
		0.5,
		0.15,
		0.555,
		0.46,
		0.66,
		-0.14,
		0.76,
		0,
		1,
		0
	);
	let cheer = K(
		0,
		0,
		0.12,
		-0.1,
		0.25,
		-0.2,
		0.36,
		1.08,
		0.41,
		1,
		0.5,
		1,
		0.57,
		0.1,
		0.62,
		-0.14,
		0.72,
		0,
		1,
		0
	);
	[-1, 1].forEach((s, i) => {
		P.arms[i] = {
			wrist: [s * (24 + 58 * clamp(cheer) - 20 * Math.max(0, -cheer)), lerp(93, -70, cheer)],
			bend: s * lerp(13, 24, clamp(cheer)),
			angle: lerp(0.12, 2.55, cheer),
			front: false,
			hand: cheer > 0.4 ? 'open' : 'rest',
			reach: clamp(cheer)
		};
		P.shrugLift[i] = 18 * cheer;
	});
	P.mouth = K(0, 0, 0.29, 0, 0.34, 1.15, 0.5, 1, 0.55, 0, 0.62, 0.55, 0.8, 0, 1, 0);
	P.joy = K(0, 0, 0.34, 0, 0.355, 1, 0.49, 1, 0.5, 0, 1, 0);
	P.blink = Math.max(blinkAt(t, 0.19), blinkAt(t, 0.545));
	P.wide = pulse(t, 0.27, 0.08);
	P.slams = [0.545];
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
function point(P, t, K) {
	let out = K(
			0,
			0,
			0.09,
			-0.2,
			0.18,
			1.1,
			0.24,
			1,
			0.4,
			1,
			0.45,
			1.07,
			0.52,
			1,
			0.74,
			1,
			0.87,
			-0.06,
			0.95,
			0,
			1,
			0
		),
		g = clamp(out);
	P.arms[0] = {
		wrist: [lerp(-24, -100, out), lerp(93, 4, g)],
		bend: lerp(-13, -9, g),
		angle: lerp(0.12, 1.6, g),
		front: false,
		hand: g > 0.35 ? 'point' : 'rest',
		reach: g
	};
	P.arms[1] = {
		wrist: [8, 66],
		bend: 44 * g + 13,
		angle: -1.1 * g,
		front: g > 0.4,
		hand: 'rest',
		reach: 0
	};
	P.hip[0] += 15 * out;
	P.lean -= 22 * out;
	P.headX -= 10 * out;
	P.tilt -= 0.12 * out;
	P.yaw = K(
		0,
		0,
		0.07,
		0.2,
		0.17,
		-0.7,
		0.37,
		-0.62,
		0.47,
		0.1,
		0.62,
		0.1,
		0.7,
		-0.55,
		0.84,
		0,
		1,
		0
	);
	P.gaze = [K(0, 0, 0.05, -1, 0.38, -1, 0.43, 0, 0.64, 0, 0.67, -1, 0.85, 0, 1, 0), 0];
	P.pitch = K(0, 0, 0.09, 0.2, 0.19, -0.1, 0.45, 0.14, 0.5, -0.06, 0.7, 0, 1, 0);
	P.mouth = K(0, 0, 0.14, 0, 0.2, 0.75, 0.38, 0.55, 0.46, 0.9, 0.62, 0.8, 0.8, 0, 1, 0);
	P.brow = [6 * g, 2 * g];
	P.joy = K(0, 0, 0.48, 0, 0.52, 1, 0.6, 1, 0.64, 0, 1, 0);
	P.blink = blinkAt(t, 0.1);
	P.sx = 1 + 0.025 * pulse(t, 0.15, 0.09);
}
function shrug(P, t, K) {
	let up = K(0, 0, 0.08, -0.2, 0.2, 1.12, 0.27, 1, 0.72, 1, 0.76, 1.08, 0.88, -0.07, 0.95, 0, 1, 0),
		g = clamp(up);
	let side = K(0, 0, 0.34, 0, 0.43, 1, 0.56, 1, 0.66, 0, 1, 0);
	[-1, 1].forEach((s, i) => {
		P.arms[i] = {
			wrist: [s * lerp(24, 72, g), lerp(93, 20, g) - s * 7 * side],
			bend: s * lerp(13, 35, g),
			angle: lerp(0.12, 2.05, g),
			elbow: [s * 30, 72 - s * 5 * side],
			front: false,
			hand: 'open',
			reach: g
		};
		P.shrugLift[i] = 34 * up + s * 5 * side;
	});
	P.headY += 9 * up;
	P.lean += 7 * up;
	P.tilt += 0.24 * K(0, 0, 0.2, 1, 0.38, 1, 0.5, -0.75, 0.7, -0.75, 0.86, 0, 1, 0);
	P.yaw = K(0, 0, 0.16, 0, 0.26, -0.45, 0.38, -0.45, 0.52, 0.5, 0.7, 0.45, 0.84, 0, 1, 0);
	P.pitch = K(0, 0, 0.1, 0.18, 0.24, -0.12, 0.72, -0.12, 0.88, 0.1, 1, 0);
	P.lid = K(0, 0, 0.1, 0, 0.2, 0.48, 0.76, 0.48, 0.86, 0, 1, 0);
	P.gaze = [
		K(0, 0, 0.34, 0, 0.4, -0.6, 0.47, 0, 0.54, 0.7, 0.68, 0.7, 0.74, 0, 1, 0),
		K(0, 0, 0.34, 0, 0.4, -1.4, 0.47, -1.8, 0.54, -1, 0.6, 0, 1, 0)
	];
	P.brow = [7 * g, 2 * g];
	P.flat = K(0, 0, 0.1, 0, 0.2, 1, 0.76, 1, 0.88, 0, 1, 0);
	P.blink = Math.max(blinkAt(t, 0.12), blinkAt(t, 0.72));
	P.sy = 1 + K(0, 0, 0.08, -0.035, 0.2, 0.035, 0.3, 0, 1, 0);
}
function uncleSam(P, t, K) {
	let aim = K(
			0,
			0,
			0.1,
			0,
			0.16,
			-0.16,
			0.27,
			1.2,
			0.33,
			0.96,
			0.38,
			1,
			0.52,
			1,
			0.56,
			1.14,
			0.62,
			1,
			0.76,
			1,
			0.9,
			0,
			1,
			0
		),
		g = clamp(aim);
	P.aim = aim;
	P.arms[1] = {
		wrist: [lerp(24, -26, g), lerp(93, 34, aim)],
		bend: lerp(13, 62, g),
		angle: -1.1 * g,
		front: g > 0.3,
		hand: g > 0.45 ? 'jab' : 'rest',
		reach: g
	};
	P.arms[0] = {
		wrist: [lerp(-24, -8, g), lerp(93, 74, g)],
		bend: lerp(-13, -52, g),
		angle: -1.15 * g,
		front: g > 0.4,
		hand: 'rest'
	};
	P.lean -= 6 * g;
	P.headY += 11 * g;
	P.headX -= 8 * g;
	P.tilt = -0.07 * g;
	P.pitch = K(
		0,
		0,
		0.15,
		-0.2,
		0.27,
		0.22,
		0.36,
		0.1,
		0.52,
		0.1,
		0.57,
		0.28,
		0.66,
		0.1,
		0.9,
		0,
		1,
		0
	);
	P.yaw = K(0, 0, 0.1, 0.3, 0.22, 0, 1, 0);
	P.browTilt = -0.4 * g;
	P.brow = [-3 * g, -3 * g];
	P.lid = 0.22 * g;
	P.blink = Math.max(blinkAt(t, 0.12), blinkAt(t, 0.88));
	P.joy = K(0, 0, 0.65, 0, 0.68, 0, 1, 0);
	P.sy = 1 + K(0, 0, 0.16, -0.05, 0.27, 0.05, 0.35, 0, 0.52, 0, 0.57, 0.025, 0.64, 0, 1, 0);
	P.shrugLift = [8 * g, 18 * g];
}
function wave(P, t, K) {
	let up = K(0, 0, 0.07, -0.12, 0.2, 1.08, 0.27, 1, 0.74, 1, 0.88, -0.05, 0.95, 0, 1, 0);
	let swing = K(0, 0, 0.2, 0, 0.28, 1, 0.37, -1, 0.46, 1, 0.55, -1, 0.64, 0.8, 0.72, 0, 1, 0);
	let g = clamp(up);
	P.arms[1] = {
		wrist: [lerp(24, 84, g) + 19 * swing, lerp(93, -62, up) + 5 * Math.abs(swing)],
		bend: lerp(13, 36, g),
		angle: lerp(0.12, 2.85, up) - 0.42 * swing,
		elbow: [58 + 5 * swing, 6],
		front: false,
		hand: 'open',
		reach: g
	};
	P.shrugLift[1] = 14 * up;
	P.lean -= 10 * up;
	P.headX -= 5 * up;
	P.tilt -= 0.14 * up + 0.035 * swing;
	P.yaw = K(0, 0, 0.08, -0.15, 0.2, 0.34, 0.7, 0.25, 0.86, 0, 1, 0);
	P.pitch = K(0, 0, 0.07, 0.16, 0.18, -0.2, 0.32, -0.08, 0.74, -0.1, 0.86, 0.1, 1, 0);
	P.mouth = K(0, 0, 0.1, 0, 0.2, 1, 0.72, 0.9, 0.86, 0, 1, 0);
	P.joy = K(0, 0, 0.44, 0, 0.48, 1, 0.66, 1, 0.7, 0, 1, 0);
	P.blink = blinkAt(t, 0.1);
	P.brow = [4 * g, 4 * g];
	P.sy = 1 + K(0, 0, 0.07, -0.045, 0.2, 0.045, 0.3, 0, 0.74, 0, 0.86, -0.03, 1, 0);
	P.tailSwish = 18 * swing;
}
function worry(P, t, K) {
	let panic = K(0, 0, 0.06, 0, 0.12, 1.15, 0.17, 1, 0.8, 1, 0.92, 0, 1, 0),
		g = clamp(panic);
	let toss = K(0, 0, 0.1, 0, 0.19, 1.08, 0.24, 1, 0.36, 0, 1, 0);
	let fold = K(0, 0, 0.25, 0, 0.37, 1.06, 0.43, 1, 0.78, 1, 0.9, 0, 1, 0);
	let tremble = sin(t * TAU * 27) * clamp(fold);
	[-1, 1].forEach((s, i) => {
		let arm = restArm(s, t);
		arm = blendArm(
			arm,
			{
				wrist: [s * 86, -56],
				bend: s * 40,
				angle: 2.7,
				front: false,
				hand: 'open'
			},
			clamp(toss)
		);
		arm = blendArm(
			arm,
			{
				wrist: [s * 13 + 1.6 * tremble, 43 + s * 5 + 1.4 * tremble],
				bend: s * 31,
				angle: -1.4,
				front: true,
				hand: 'rest'
			},
			clamp(fold)
		);
		P.arms[i] = arm;
		P.shrugLift[i] = 28 * toss + 17 * fold + 1.5 * tremble * s;
	});
	P.rise += 12 * fold - 14 * toss;
	P.headY += 19 * fold - 17 * toss;
	P.headX += 1.8 * tremble;
	P.yaw = K(0, 0, 0.42, 0, 0.46, -0.55, 0.54, -0.55, 0.58, 0.55, 0.67, 0.55, 0.71, 0, 1, 0);
	P.gaze = [K(0, 0, 0.4, 0, 0.43, -1, 0.53, -1, 0.55, 1, 0.66, 1, 0.69, 0, 1, 0), 0];
	P.pitch = -0.18 * toss + 0.2 * fold;
	P.tilt += 0.05 * sin(t * TAU * 3) * fold;
	P.wide = g;
	P.frown = g;
	P.browTilt = 0.55 * g;
	P.brow = [5 * g, 5 * g];
	P.blink = Math.max(blinkAt(t, 0.04), blinkAt(t, 0.87));
	P.shake = 1.1 * tremble;
	P.sy = 1 + 0.06 * toss - 0.045 * fold;
	P.tailLift = -6 * fold;
	P.tailSwish = 3 * tremble;
}
const motions = [
	idle,
	wave,
	point,
	shrug,
	laugh,
	jump,
	worry,
	hatTip,
	cashHug,
	uncleSam,
	joy,
	aussie,
	doubleBird
];
motions.push(
	motions[12],
	() => {},
	() => {},
	() => {},
	cold
);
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
function pose(m, t) {
	let P = basePose(t),
		K = (...k) => spline(t, ...k);
	for (let i = 0; i < 2; i++) P.arms[i] = restArm(i ? 1 : -1, t);
	motions[m](P, t, K);
	if (m !== 8) {
		P.chest = plus(P.hip, P.lean, -115 + P.rise);
		P.head = plus(P.chest, P.headX, -78 + P.headY);
	}
	return P;
}
const SAMPLES = 180;
const followCache = /* @__PURE__ */ new Map();
function follow(m, name, read, stiffness, damping) {
	return springLag(m + name, (u) => read(pose(m, u)), stiffness, damping);
}
function springLag(id, drive, stiffness, damping) {
	if (!followCache.has(id)) {
		let out = new Float32Array(SAMPLES),
			x = drive(0),
			v = 0,
			dt = 3 / SAMPLES;
		for (let i = 0; i < 540; i++) {
			let target = drive((i % SAMPLES) / SAMPLES);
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
function chillScene(t) {
	let q = t * TAU,
		breathe = sin(q * 2),
		K = (...k) => spline(t, ...k);
	let sip = clamp(K(0, 0, 0.2, 0, 0.34, 1, 0.56, 1, 0.68, 0, 1, 0));
	let wiggle = sin(q * 6) * (1 - sip);
	drawSun(t);
	stage();
	const spot = (f, s, h) => {
		let near = 1 + (f * 0.4 + s * 0.7) * 35e-5;
		return [
			430 + (-0.84 * f + 0.55 * s) * near,
			650 + (0.3 * f + 0.46 * s) * near - h * 0.9 * near
		];
	};
	const slab = (corners, thick, top, side) => {
		let flat = corners.map(([f, s, h]) => spot(f, s, h)),
			under = corners.map(([f, s, h]) => spot(f, s, h - thick));
		for (let i = 0; i < 4; i++) {
			let j = (i + 1) % 4;
			polygon([flat[i], flat[j], under[j], under[i]], side, 6);
		}
		polygon(flat, top, 7);
	};
	const leg = (f, s, h) =>
		tube('M' + spot(f, s, h) + ' L' + spot(f + (f > 0 ? 26 : -26), s, -40), 13, '#c98f58', null);
	c.beginPath();
	c.ellipse(430, 744, 330, 80, 0.14, 0, TAU);
	paint('#35171016');
	leg(270, -134, 60);
	leg(-70, -134, 60);
	slab(
		[
			[-60, -150, 84],
			[-220, -150, 400],
			[-220, 150, 400],
			[-60, 150, 84]
		],
		22,
		'#fbf3e8',
		'#c98f58'
	);
	slab(
		[
			[-180, -116, 320],
			[-214, -116, 388],
			[-214, 116, 388],
			[-180, 116, 320]
		],
		16,
		'#2fb7ad',
		'#1f8f87'
	);
	slab(
		[
			[-70, -150, 72],
			[322, -150, 72],
			[322, 150, 72],
			[-70, 150, 72]
		],
		28,
		'#e2ab72',
		'#a86f3f'
	);
	slab(
		[
			[-62, -132, 100],
			[312, -132, 100],
			[312, 132, 100],
			[-62, 132, 100]
		],
		24,
		'#2fb7ad',
		'#1f8f87'
	);
	for (let f of [66, 190])
		path('M' + spot(f, -130, 100) + ' L' + spot(f, 130, 100), null, '#1f8f87', 7);
	path('M' + spot(-56, 112, 100) + ' L' + spot(300, 112, 100), null, '#7fded5', 8);
	leg(284, 134, 48);
	leg(-52, 134, 48);
	let swing = 12 * sin(q - 0.7);
	volume(
		'M500 556 C590 566 646 640 ' +
			[640 + swing, 716] +
			' C' +
			[634 + swing, 760] +
			' ' +
			[590 + swing * 1.5, 776] +
			' ' +
			[570 + swing * 2, 752] +
			' C' +
			[592 + swing, 716] +
			' 556 646 462 612Z',
		fur
	);
	const farAnkle = [262, 566 + 5 * wiggle],
		nearAnkle = [300, 646 - 6 * wiggle];
	lobes([[[400, 522, 74, 42, 0.46]], ['M358 502 Q296 496 ' + farAnkle, 48]]);
	solePaw(farAnkle, -0.62 + 0.12 * wiggle, 0.84);
	let rise = -5 * breathe;
	volume(
		'M512 ' +
			(296 + rise) +
			' C460 ' +
			(330 + rise) +
			' 398 ' +
			(420 + rise) +
			' 372 508 C348 580 396 636 462 626 C536 614 566 540 598 460 C628 390 650 340 620 ' +
			(290 + rise) +
			'Z',
		'#e8505b',
		() => {
			for (let [x, y, r] of [
				[412, 500, 14],
				[590, 420, 15],
				[540, 560, 15],
				[400, 590, 13],
				[608, 330, 12],
				[500, 350, 12]
			])
				flower(x, y, r, x);
			path(
				'M520 300 C478 366 410 450 396 540 C390 600 440 628 478 604 C520 570 526 476 556 410 C580 356 590 332 582 296Z',
				cream,
				null
			);
		}
	);
	solid('M504 304 L470 372 L536 354Z', '#c93a49');
	solid('M598 300 L624 378 L556 350Z', '#c93a49');
	lobes([[[418, 572, 76, 50, 0.42]], ['M384 556 Q322 560 ' + nearAnkle, 58]]);
	solePaw(nearAnkle, -0.5 - 0.14 * wiggle, 1.04);
	let mouth = mascotHead(
		[550 - 10 * sip, 246 + 6 * sip + rise * 0.6],
		0.17 - 0.12 * sip + 0.015 * breathe,
		2.1,
		t,
		0.6 * sin(q * 2 - 0.8),
		{
			yaw: -0.7,
			pitch: K(0, 0, 0.24, 0, 0.36, 0.16, 0.58, 0.14, 0.7, -0.12, 0.88, -0.05, 1, 0),
			shades: 1,
			sip,
			mouth: 0.7 * K(0, 0, 0.7, 0, 0.76, 0.9, 0.9, 0.7, 0.96, 0, 1, 0),
			brow: [3, 3]
		}
	);
	let cup = [lerp(516, 452, sip), lerp(452, 388, sip) + rise * 0.5],
		lean = -0.2 * sip,
		rim = plus(cup, -8, -58);
	let tipEnd = between(plus(rim, -24, -46), mouth, sip);
	let straw =
		'M' +
		plus(cup, 0, -18) +
		' L' +
		rim +
		' Q' +
		[lerp(rim[0], tipEnd[0] + 20, sip), lerp(rim[1] - 34, tipEnd[1] + 10, sip)] +
		' ' +
		tipEnd;
	path(straw, null, ink, 15);
	path(straw, null, '#2fb7ad', 8);
	let surface = -46 + 9 * smooth(0.34, 0.56, t) - 9 * smooth(0.62, 0.99, t);
	at(cup, lean, () => {
		path('M0 0 L0 30 M-24 34 Q0 24 24 34', null, ink, 14);
		path('M0 0 L0 30 M-24 34 Q0 24 24 34', null, '#dff6fb', 6);
		volume('M-44 -62 Q-47 0 0 4 Q47 0 44 -62Z', '#e9fbff', () =>
			at([0, surface], -lean, () => {
				polygon(
					[
						[-80, 0],
						[80, 0],
						[80, 90],
						[-80, 90]
					],
					'#ff9d3d',
					0,
					null
				);
				polygon(
					[
						[-80, 26],
						[80, 26],
						[80, 90],
						[-80, 90]
					],
					'#f4607a',
					0,
					null
				);
			})
		);
		path('M-32 -48 Q-32 -22 -18 -10', null, '#ffffff', 6);
		oval(40, -62, 19, 19, '#ffd23f', ink);
		oval(40, -62, 9, 9, '#fff2a8');
		path('M14 -62 L30 -104', null, ink, 5);
		path('M6 -94 Q28 -132 60 -106 Q46 -112 36 -98 Q22 -112 6 -94Z', '#ff5d9e', ink, 5);
	});
	let hand = plus(cup, 38, 12),
		elbow = between([628, 466], [600, 414], sip);
	let shoulder = [584, 372 + rise],
		bend = [elbow[0] + 16, lerp(shoulder[1], elbow[1], 0.4)];
	tube(
		'M' +
			shoulder +
			' Q' +
			bend +
			' ' +
			elbow +
			' Q' +
			[elbow[0] - 30, elbow[1] + 18] +
			' ' +
			[hand[0] + 20, hand[1] + 4],
		54
	);
	let hem = curvePoint(shoulder, bend, elbow, 0.5),
		ahead = curvePoint(shoulder, bend, elbow, 0.58);
	let along = Math.atan2(ahead[1] - hem[1], ahead[0] - hem[0]),
		reachOut = Math.hypot(hem[0] - shoulder[0], hem[1] - shoulder[1]);
	at(shoulder, along, () => {
		volume(
			'M-14 -30 C' +
				[reachOut * 0.4, -48] +
				' ' +
				[reachOut * 0.8, -44] +
				' ' +
				[reachOut, -44] +
				' L' +
				[reachOut + 6, 42] +
				' C' +
				[reachOut * 0.6, 40] +
				' ' +
				[reachOut * 0.2, 36] +
				' -20 26 C-34 8 -32 -18 -14 -30Z',
			'#e8505b',
			() => {
				flower(reachOut * 0.45, -6, 11, 0.4);
				path('M' + [reachOut - 12, -46] + ' L' + [reachOut - 8, 46], null, '#c93a49', 9);
			}
		);
	});
	handEnd([hand[0] + 20, hand[1] + 4], [elbow[0] - 30, elbow[1] + 18], 54, 0.9);
}
function coffeeCup(tip, rise, ripple, phase) {
	const slant = (x) => -Math.tan(tip) * x - (rise * x) / 34 + ripple * sin(x * 0.17 + phase);
	at([0, 0], tip, () => {
		c.beginPath();
		c.ellipse(-44, 6, 17, 15, 0, 0, TAU);
		paint(null, '#666666', 11);
		path('M-42 -14 L42 -14 C42 22 24 36 0 36 C-24 36 -42 22 -42 -14Z', '#f6f6f6', '#666666', 9);
		path('M16 -8 L37 -8 C35 14 24 28 8 32Z', '#cfcfcf', null);
		c.beginPath();
		c.ellipse(0, -14, 42, 15, 0, 0, TAU);
		paint('#f6f6f6', '#666666', 9);
		c.beginPath();
		c.ellipse(0, -14, 35, 11, 0, 0, TAU);
		paint('#d6d6d6');
		const crest = [],
			front = [];
		for (let i = 0; i <= 24; i++) {
			let x = -35 + (70 * i) / 24,
				bowl = Math.sqrt(Math.max(0, 1 - (x / 35) ** 2)),
				low = -14 + 11 * bowl;
			crest.push([x, Math.min(low, -14 - 9 * bowl + slant(x))]);
			front.unshift([x, low]);
		}
		path('M' + [...crest, ...front].join(' L') + 'Z', '#5a2e08', '#3b1c04', 2.5);
		path(
			'M' +
				crest
					.slice(2, -2)
					.map(([x, y]) => [x * 0.9, y + 3.5])
					.join(' L'),
			null,
			'#b0753a',
			3.4
		);
		path(
			'M' +
				crest
					.slice(5, 11)
					.map(([x, y]) => [x, y + 8])
					.join(' L'),
			null,
			'#e2b27a',
			3.4
		);
		c.beginPath();
		c.ellipse(0, -14, 38.5, 13, 0, 0.06, pi - 0.06);
		paint(null, '#f6f6f6', 6);
		c.beginPath();
		c.ellipse(0, -14, 42, 15, 0, 0, pi);
		paint(null, '#666666', 5);
	});
}
function coffeeSplash(t, calm) {
	if (calm <= 0) return;
	for (let start of [0.06, 0.19, 0.81, 0.935]) {
		let u = (t - start) / 0.11;
		if (u <= 0 || u >= 1) continue;
		let arc = 4 * u * (1 - u);
		for (let [dx, high, r] of [
			[-24, 38, 5],
			[4, 58, 6.5],
			[27, 32, 4.2]
		]) {
			c.globalAlpha = calm;
			c.beginPath();
			c.ellipse(
				dx * (0.35 + 0.65 * sin(u * pi)),
				-18 - high * arc,
				r * (1 - 0.15 * arc),
				r * (1 + 0.3 * Math.abs(1 - 2 * u)),
				0,
				0,
				TAU
			);
			paint('#6b3a12', '#3b1c04', 2);
		}
	}
	c.globalAlpha = 1;
}
function surfCup(u) {
	let sip = clamp(spline(u, 0, 0, 0.24, 0, 0.38, 1, 0.62, 1, 0.76, 0, 1, 0));
	return [
		-13 * sin(u * TAU * 2) + lerp(532, 462, sip),
		5.5 * sin(u * TAU * 4) + lerp(418, 262, sip)
	];
}
function surfScene(t) {
	let q = t * TAU,
		K = (...k) => spline(t, ...k);
	let slope = sin(q * 2),
		heave = 11 * sin(q * 4),
		sip = clamp(K(0, 0, 0.24, 0, 0.38, 1, 0.62, 1, 0.76, 0, 1, 0));
	let pitch = 0.042 * slope,
		lean = -13 * slope;
	stage();
	c.translate(0, 8);
	at([0, heave * 0.4], 0, () => {
		solid(
			'M130 768 C150 740 200 722 262 720 C330 640 470 650 566 600 C640 566 690 520 752 480 C768 506 760 528 748 540 C790 540 818 566 810 600 C820 700 736 800 640 852 C520 930 300 932 196 872 C120 850 112 812 168 800 C130 800 118 784 130 768Z',
			sea,
			0,
			null
		);
		solid(
			'M196 806 C190 868 270 908 380 902 C560 900 690 800 770 600 C790 570 770 556 740 575 C640 660 560 700 430 730 C330 745 210 760 196 806Z',
			seaDeep,
			0,
			null
		);
		solid('M668 660 C700 600 745 560 788 565 C800 610 770 690 700 745Z', seaDeep, 0, null);
	});
	at([0, heave * 0.7], 0, () =>
		wake(t, [
			[[676, 610], [744, 650], 165, 14, 4, 2, -0.62],
			[[724, 668], [680, 730], 150, 14, 3, 9, -0.2]
		])
	);
	const rider = () => {
		let swing = sin(q * 2 - 1.1),
			tailTip = [166 + 14 * swing, 628 + 12 * swing];
		volume(
			'M394 510 C354 540 322 606 266 624 l-14 -6 3 7 -13 -3 4 6 C220 636 190 630 ' +
				tailTip +
				' C' +
				[tailTip[0] + 2, tailTip[1] + 54] +
				' 246 710 308 696 C372 680 410 640 436 590Z',
			fur
		);
		let farHip = [590 + lean, 566 + heave * 0.5],
			farKnee = [610 + lean * 0.6, 622 + heave * 0.25],
			farAnkle = [570, 672];
		lobes([
			[[...farHip, 46, 60, -0.35]],
			['M' + plus(farHip, 6, 20) + ' Q' + farKnee + ' ' + farAnkle, 46]
		]);
		plantedFoot(farAnkle, farKnee, 46, -0.34, 0.86, 1);
		c.save();
		c.translate(lean, heave * 0.5);
		volume(
			'M386 262 C390 330 340 372 340 468 C316 560 342 668 474 674 C598 674 648 590 634 482 C628 390 590 332 592 262Z',
			fur,
			() => {
				path(
					'M410 262 C410 360 374 440 378 540 C384 622 430 640 492 636 C576 632 606 576 598 492 C590 396 556 340 566 262Z',
					cream,
					null
				);
			}
		);
		c.restore();
		let nearHip = [388 + lean * 0.6, 584 + heave * 0.35],
			nearKnee = [340 + lean * 0.3, 658 + heave * 0.2],
			nearAnkle = [358, 716];
		lobes([
			[[...nearHip, 60, 74, 0.38]],
			['M' + plus(nearHip, -12, 24) + ' Q' + nearKnee + ' ' + nearAnkle, 54]
		]);
		plantedFoot(nearAnkle, nearKnee, 54, -0.28, 1.02, -1);
		c.save();
		c.translate(lean, heave * 0.5);
		let head = [490 + lean * 0.3, 186 + 3 * slope + 7 * sip],
			saucer = [530, 500];
		let mouth = mascotHead(head, -0.04 - 0.05 * slope + 0.07 * sip, 2.4, t, sin(q * 4 - 1.2), {
			yaw: -0.72,
			pitch: 0.12 * sip + 0.03 * sin(q * 4),
			shades: 1,
			sip,
			mouth: 0.7 * K(0, 0, 0.78, 0, 0.83, 0.9, 0.92, 0.7, 0.97, 0, 1, 0),
			brow: [2 + 2 * slope, 2 - 2 * slope]
		});
		tube('M576 326 C632 372 652 452 616 480 C604 492 590 494 582 502', 62);
		c.beginPath();
		c.ellipse(saucer[0], saucer[1], 62, 20, 0, 0, TAU);
		paint('#f6f6f6', '#666666', 9);
		c.beginPath();
		c.ellipse(saucer[0], saucer[1] - 1, 28, 8, 0, 0, TAU);
		paint(null, '#9a9a9a', 6);
		handEnd([582, 502], [608, 496], 62, 0.8);
		let cup = between([532, 418], [mouth[0] + 10, mouth[1] + 26], sip),
			tip = -0.34 * sip;
		let wrist = [cup[0] - 86, cup[1] + 18],
			elbow = between([346, 440], [340, 392], sip);
		tube(
			'M400 322 C364 346 ' +
				[elbow[0] - 10, elbow[1] - 30] +
				' ' +
				elbow +
				' Q' +
				[elbow[0] + 20, elbow[1] + 22] +
				' ' +
				wrist,
			60
		);
		let sideways = springLag('cupSide', (u) => surfCup(u)[0], 190, 3.5)(t),
			jolt = springLag('cupLift', (u) => surfCup(u)[1], 420, 5)(t);
		at(cup, 0, () => {
			c.scale(1.4, 1.4);
			coffeeCup(
				tip,
				clamp(sideways * 1.1, -13, 13),
				clamp(Math.abs(jolt) * 0.7 + Math.abs(sideways) * 0.12, 0.4, 4.5),
				t * TAU * 12
			);
			coffeeSplash(t, 1 - smooth(0, 0.2, sip));
		});
		handEnd(wrist, [elbow[0] + 20, elbow[1] + 22], 60, 0.76);
		if (sip < 0.4)
			for (let k of [-1, 1]) {
				let u = (t * 3 + (k + 1) * 0.23) % 1;
				c.globalAlpha = sin(u * pi) * 0.55;
				path(
					'M' +
						[cup[0] + k * 14 + 58 * u * u, cup[1] - 40 - 46 * u] +
						' q' +
						[14 * k + 10 * u, -15] +
						' ' +
						[20 * u, -30],
					null,
					'#9a9a9a',
					6
				);
				c.globalAlpha = 1;
			}
		c.restore();
	};
	at([468, 752 + heave], pitch, () => {
		c.translate(-468, -752);
		const deck =
			'M214 830 C196 792 250 742 380 696 C530 640 690 600 722 642 C750 682 660 750 530 800 C380 860 238 876 214 830Z';
		at([0, 24], 0, () => solid(deck, '#b84a00', 9));
		volume(deck, '#ff6a00', () => {
			path('M190 818 C320 790 560 700 740 620 L746 664 C570 744 340 832 214 860Z', '#fff7ee', null);
			path('M236 792 C300 740 470 672 640 636', null, '#ff9a52', 13);
		});
		path(deck, null, '#b84a00', 9);
		path(deck, null, ink, 4);
		c.translate(468, 752);
		c.rotate(-pitch);
		c.translate(-468, -752 - heave);
		c.save();
		c.translate(0, heave);
		rider();
		c.restore();
	});
	at([0, heave * 0.7], 0, () => {
		let swell = 5 * sin(q * 4 + 1);
		let lip =
			'M590 806 C580 772 612 760 636 776 C628 738 668 726 690 746 C684 708 720 694 742 710 C730 680 750 662 776 676';
		path(lip + ' C760 760 690 818 590 806Z', sea, null);
		at([0, swell], 0, () => path(lip, null, seaLine, 13));
		path('M596 826 C660 832 730 790 766 728', null, seaDeep, 9);
	});
	at([0, heave * 0.7], 0, () => wake(t, [[[300, 890], [640, 806], 140, 14, 3, 5]]));
}
function logDesk() {
	const x = 458,
		y = 500,
		rx = 334,
		ry = 122,
		turn = 0.27,
		depth = 50;
	const rim = (a, k = 1, drop = 0) => {
		let px = cos(a) * rx * k,
			py = sin(a) * ry * k;
		return [x + px * cos(turn) - py * sin(turn), y + px * sin(turn) + py * cos(turn) + drop];
	};
	const loop = (k, drop = 0, wobble = 0, seed = 0) => {
		const points = [];
		for (let i = 0; i < 64; i++) {
			let a = (i / 64) * TAU;
			points.push(
				rim(a, k * (1 + wobble * (sin(a * 3 + seed) + 0.6 * sin(a * 7 + seed * 2))), drop)
			);
		}
		return 'M' + points.join(' L') + 'Z';
	};
	let leftmost = Math.atan2(-122 * sin(turn), rx * cos(turn)) + pi;
	const front = [];
	for (let i = 0; i <= 40; i++) front.push(rim(leftmost - (i / 40) * pi));
	path(
		'M' +
			front.join(' L') +
			' L' +
			front
				.slice()
				.reverse()
				.map((p) => plus(p, 0, depth))
				.join(' L') +
			'Z',
		'#7a4a26',
		ink,
		7
	);
	for (let i = 2; i < 40; i += 3) {
		let [bx, by] = front[i],
			long = depth * (0.45 + 0.4 * grain(i, 61));
		path(
			'M' +
				[bx, by + 8 + 10 * grain(i, 62)] +
				' q' +
				[6 * grain(i, 63) - 3, long * 0.5] +
				' ' +
				[2, long],
			null,
			'#4f2c14',
			6
		);
		path('M' + [bx + 9, by + 12] + ' l1 20', null, '#a26a3a', 4);
	}
	path(loop(1, 0, 0.006, 1), '#8f5a30', ink, 7);
	path(loop(0.92, 0, 0.008, 2), '#efc48b', null);
	for (let [k, width] of [
		[0.78, 5],
		[0.63, 3],
		[0.5, 6],
		[0.36, 3],
		[0.24, 5],
		[0.12, 3]
	])
		at([0 + (1 - k) * 26, (1 - k) * 8], 0, () =>
			path(loop(k, 0, 0.018, k * 17), null, '#c58a4e', width)
		);
	let heart = plus(rim(0, 0), 26, 8);
	oval(heart[0], heart[1], 14, 7, '#a96c35');
	for (let [a, k] of [
		[0.5, 0.62],
		[2.7, 0.5],
		[4.4, 0.7]
	])
		path('M' + heart + ' L' + rim(a, k), null, '#b4783f', 3.4);
	path(loop(0.92, 0, 0.008, 2), null, '#5f3819', 3.4);
}
function laptopDeck() {
	const A = [268, 478],
		U = [180, 108],
		V = [178, -80];
	const spot = (u, v) => [A[0] + U[0] * u + V[0] * v, A[1] + U[1] * u + V[1] * v];
	const slab = (u, v, w, h, fill, width, stroke) =>
		polygon([spot(u, v), spot(u + w, v), spot(u + w, v + h), spot(u, v + h)], fill, width, stroke);
	polygon(
		[spot(0, 0), spot(1, 0), plus(spot(1, 0), 0, 10), plus(spot(0, 0), 0, 10)],
		'#8d9097',
		5,
		'#4c4c4c'
	);
	polygon(
		[spot(1, 0), spot(1, 1), plus(spot(1, 1), 0, 10), plus(spot(1, 0), 0, 10)],
		'#9da1a8',
		5,
		'#4c4c4c'
	);
	slab(0, 0, 1, 1, '#d5d8dd', 5, '#4c4c4c');
	slab(0.04, 0.05, 0.92, 0.62, '#b4b8bf', 0, null);
	for (let row = 0; row < 4; row++)
		for (let col = 0; col < 11; col++)
			slab(0.055 + col * 0.0825, 0.07 + row * 0.12, 0.062, 0.088, '#41434a', 0, null);
	for (let col of [0, 1, 2, 8, 9, 10])
		slab(0.055 + col * 0.0825, 0.55, 0.062, 0.088, '#41434a', 0, null);
	slab(0.3025, 0.55, 0.392, 0.088, '#41434a', 0, null);
	slab(0.31, 0.72, 0.38, 0.23, '#c3c7cd', 3, '#8d9097');
}
function soundBars([x, y], t, hit, typing) {
	let loud = clamp(typing);
	if (loud <= 0) return;
	c.globalAlpha = loud;
	for (let [i, reach] of [34, 62, 96, 70, 112, 56, 38].entries()) {
		let height =
			14 + reach * (0.55 + 0.45 * sin(t * TAU * (9 + (i % 3) * 3) + i * 2.1)) * (0.35 + 0.65 * hit);
		path(
			'M' + [x + (i - 3) * 25, y - height / 2] + ' L' + [x + (i - 3) * 25, y + height / 2],
			null,
			i % 2 ? '#EA580C' : fur,
			13
		);
	}
	c.globalAlpha = 1;
}
function typingScene(t) {
	let q = t * TAU,
		K = (...k) => spline(t, ...k);
	let bob = 9 * sin(q * 2),
		desk = 9 * sin(q * 2 - 0.45),
		roll = 0.012 * sin(q * 2 - 0.9);
	let typing = 1 - smooth(0.56, 0.6, t) + smooth(0.8, 0.84, t);
	let strike = (phase) => {
		let u = (t * 18 + phase) % 1;
		return (u < 0.28 ? (u / 0.28) ** 2 : 1 - smooth(0.28, 1, u)) * typing;
	};
	let near = strike(0),
		far = strike(0.5);
	let cheer = K(0, 0, 0.56, 0, 0.62, 1, 0.78, 1, 0.84, 0, 1, 0),
		hum = sin(q * 6);
	stage();
	solid(
		'M8 652 C10 560 90 522 150 528 C170 470 330 452 470 470 C660 440 886 540 884 660 C882 780 680 856 450 856 C200 856 6 770 8 652Z',
		sea,
		0,
		null
	);
	for (let i = 0; i < 2; i++) {
		let u = (t * 2 + i * 0.5) % 1;
		c.globalAlpha = (1 - u) * 0.75;
		c.beginPath();
		c.ellipse(478, 668, 300 + 112 * u, 118 + 58 * u, 0, 0, TAU);
		paint(null, foam, 7);
		c.globalAlpha = 1;
	}
	c.beginPath();
	c.ellipse(476, 668 + bob * 0.4, 322, 132, 0, 0, TAU);
	paint(seaDeep);
	c.save();
	c.translate(0, bob);
	volume(
		'M540 330 C470 380 410 450 300 500 C220 535 160 580 176 640 C220 720 380 726 520 706 C680 690 800 630 808 540 C830 450 812 390 790 330Z',
		fur,
		() =>
			path(
				'M500 390 C420 450 260 500 214 606 C260 668 420 650 520 606 C660 540 728 470 712 380Z',
				cream,
				null
			)
	);
	c.restore();
	at([450, 520 + desk], roll, () => {
		c.translate(-450, -520);
		logDesk();
		laptopDeck();
		let farHand = [490, 454 + 14 * far];
		tube('M626 392 C540 372 428 306 422 366 C418 410 446 430 ' + farHand, 56);
		handEnd(farHand, [446, 422], 56, 0.84);
		polygon(
			[
				[237, 308],
				[244, 304],
				[437, 428],
				[430, 432]
			],
			'#e6e8eb',
			5,
			'#4c4c4c'
		);
		polygon(
			[
				[430, 432],
				[437, 428],
				[455, 582],
				[448, 586]
			],
			'#8d9097',
			5,
			'#4c4c4c'
		);
		polygon(
			[
				[237, 308],
				[430, 432],
				[448, 586],
				[268, 478]
			],
			'#c9ccd1',
			6,
			'#4c4c4c'
		);
		badge([343, 450], [1, 0.36], [0.07, 1], 36, t);
	});
	mascotHead(
		[652, 288 + desk * 0.3 + 3 * near - 8 * cheer],
		0.06 + 0.05 * hum * (1 - cheer) + 0.13 * cheer - 0.02 * near,
		2.75,
		t,
		sin(q * 2 - 1.3) + 0.4 * hum,
		{
			yaw: lerp(-0.85, -0.2, cheer),
			pitch: 0.14 * (1 - cheer) - 0.05 * cheer + 0.025 * near,
			gaze: [-1.2 * (1 - cheer), 1 * (1 - cheer)],
			joy: cheer > 0.5 ? 1 : 0,
			mouth: 0.42 + 0.36 * cheer,
			brow: [3 + 3 * cheer, 3 + 3 * cheer],
			blink: Math.max(blinkAt(t, 0.22), blinkAt(t, 0.4), blinkAt(t, 0.92))
		}
	);
	let press = [548, 512 + desk + 14 * near];
	tube(
		'M764 ' +
			(398 + bob) +
			' C834 ' +
			(446 + bob) +
			' 828 ' +
			(520 + bob * 0.5) +
			' 752 ' +
			(526 + desk) +
			' C700 ' +
			(534 + desk) +
			' 668 ' +
			(512 + desk) +
			' ' +
			[press[0] + 56, press[1] - 6],
		60
	);
	handEnd([press[0] + 56, press[1] - 6], [668, 512 + desk], 60, 0.95);
	if (near > 0.55) strokes(500, 520 + desk, pi + 0.6, 1.3, 26, 48, 3, (near - 0.55) * 2, 7);
	soundBars([302, 262 + desk * 0.5], t, Math.max(near, far), typing);
	let wave = (lift) =>
		'M156 ' +
		(596 + lift) +
		' C220 ' +
		(660 + lift) +
		' 270 ' +
		(626 + lift) +
		' 330 ' +
		(676 + lift) +
		' C390 ' +
		(724 + lift) +
		' 430 ' +
		(690 + lift) +
		' 500 ' +
		(712 + lift) +
		' C580 ' +
		(726 + lift) +
		' 640 ' +
		(664 + lift) +
		' 690 ' +
		(668 + lift) +
		' C730 ' +
		(670 + lift) +
		' 750 ' +
		(630 + lift) +
		' 786 ' +
		(634 + lift);
	path(
		wave(bob) + ' C760 760 620 800 476 800 C310 800 170 720 156 ' + (596 + bob) + 'Z',
		seaDeep,
		null
	);
	path(wave(bob + 13), null, foam, 10);
	path(wave(bob), null, seaLine, 13);
	waterDash(446, 816, 44);
	waterDash(748, 742, 52);
	for (let [x, y, phase, turn, size] of [
		[90, 590, 0, -0.16, 0.88],
		[238, 738, 0.9, 0.12, 1.02]
	]) {
		at([x, y + 9 * sin(q * 2 + phase) + 2], turn, () => {
			c.scale(2.5 * size, 2.5 * size);
			drawHand(
				{
					wrist: [0, 0],
					control: [0, 30],
					s: 1,
					A: {
						hand: 'open',
						angle: pi
					}
				},
				{}
			);
		});
		polygon(
			[
				[x - 66, y + 34],
				[x + 66, y + 34],
				[x + 58, y + 62],
				[x - 58, y + 62]
			],
			sea,
			0,
			null
		);
		waterDash(x, y + 36, 50);
	}
}
function tooth(x, y, length, angle) {
	at([x, y], angle, () =>
		path(
			'M-4 0 Q0 -2 4 0 Q3 ' + length * 0.6 + ' -1 ' + length + ' Q-4 ' + length * 0.55 + ' -4 0Z',
			'#fff6e0',
			ink,
			1.7
		)
	);
}
function drawVest(S, body) {
	let [x, y] = S.hip,
		[a, h] = S.chest;
	c.save();
	c.clip(new Path2D(body));
	c.beginPath();
	c.rect(-300, h - 30, 600, y + 14 - (h - 30));
	c.clip();
	for (let s of [-1, 1]) {
		let inner =
			'M' +
			[a + s * 17, h - 32] +
			' C' +
			[a + s * 13, h + 14] +
			' ' +
			[x + s * 30, y - 48] +
			' ' +
			[x + s * 25, y + 14];
		path(
			inner + ' L' + [x + s * 110, y + 14] + ' L' + [a + s * 110, h - 32] + 'Z',
			'#7a4a2b',
			null
		);
		path(inner, null, ink, 3);
		path(
			'M' +
				[a + s * 26, h - 20] +
				' C' +
				[a + s * 23, h + 16] +
				' ' +
				[x + s * 38, y - 46] +
				' ' +
				[x + s * 34, y + 8],
			null,
			'#d29a63',
			1.8
		);
		path('M' + [x + s * 36, y - 40] + ' q' + [s * 10, 3] + ' ' + [s * 20, 0], null, ink, 2.4);
		oval(x + s * 45, y - 34, 2.6, 2.6, '#e8bd6a', ink);
	}
	path(
		'M' +
			[x - 80, y - 4] +
			' Q' +
			[x, y + 8] +
			' ' +
			[x + 80, y - 4] +
			' L' +
			[x + 80, y + 11] +
			' Q' +
			[x, y + 23] +
			' ' +
			[x - 80, y + 11] +
			'Z',
		'#4a2a1c',
		ink,
		2.4
	);
	path('M' + [x - 11, y] + ' h22 v16 h-22Z', '#ffd175', ink, 2.4);
	path('M' + [x - 5, y + 5] + ' h10 v6 h-10Z', '#4a2a1c', null);
	path(body, null, ink, 6);
	c.restore();
}
function drawNecklace(S, swing) {
	let [a, h] = S.chest,
		cord = [
			[a - 27, h - 30],
			[a + swing, h + 26],
			[a + 27, h - 30]
		];
	path('M' + cord[0] + ' Q' + cord[1] + ' ' + cord[2], null, '#3b2417', 2.6);
	for (let u of [0.28, 0.39, 0.5, 0.61, 0.72]) {
		let [x, y] = curvePoint(...cord, u);
		tooth(x, y, u === 0.5 ? 18 : 12, (0.5 - u) * 0.9 + swing * 0.012);
	}
}
function bushHat() {
	path(
		'M-43 2 C-45 -22 -35 -41 -20 -39 Q-8 -31 0 -33 Q8 -31 20 -39 C35 -41 45 -22 43 2Z',
		'#a8733f',
		ink,
		3
	);
	path('M-30 -31 Q-33 -22 -33 -14', null, '#cf9a60', 3.5);
	path('M-43 -12 Q0 -4 43 -12 L44 2 Q0 10 -44 2Z', '#4a2a1c', ink, 2.4);
	for (let k of [-2, -1, 0, 1, 2]) tooth(k * 15, -8 + (2 - Math.abs(k)) * 1.6, 10, k * -0.06);
	path(
		'M-78 -4 Q-60 -3 -42 -1 Q0 8 42 -1 Q60 -3 78 -4 Q70 11 42 12 Q0 21 -42 12 Q-70 11 -78 -4Z',
		'#8f5f32',
		ink,
		3
	);
	path('M-58 6 Q0 20 58 6', null, '#c18c55', 2);
}
function samHat(S, sway) {
	path('M-49 2 L-61 -70 Q0 -81 61 -70 L49 2Z', '#fff9e9');
	for (let k of [-2, -1, 0, 1, 2])
		path(
			'M' +
				[k * 20 - 6, -2] +
				' L' +
				[k * 23 - 7, -74 + Math.abs(k) * 2] +
				' l14 0 L' +
				[k * 20 + 6, -2] +
				'Z',
			'#db3440',
			null
		);
	path('M-53 -26 Q0 -20 53 -26 L50 0 Q0 6 -50 0Z', '#214982');
	for (let k of [-2, -1, 0, 1, 2]) {
		let pts = [];
		for (let n = 0; n < 10; n++) {
			let rad = n % 2 ? 3.8 : 8.4;
			pts.push([k * 20 + rad * sin((n * pi) / 5), -11 - k * k * 0.72 - rad * cos((n * pi) / 5)]);
		}
		path('M' + pts.join(' L') + 'Z', 'white', null);
	}
	oval(0, 1, 75, 8, '#fff9ed', ink);
	path('M-67 3 Q0 12 67 3', null, '#d3393f', 3);
}
function fedora() {
	path('M-44 1 L-37 -33 Q-35 -42 -23 -40 Q0 -33 23 -40 Q36 -42 37 -33 L44 1Z', '#493436');
	path('M-42 -12 Q0 -6 42 -12 L44 0 Q0 8 -44 0Z', '#d37537');
	oval(0, 2, 61, 7, '#513738', ink);
}
function briefcase(G, swing) {
	at(plus(G.wrist, 2, 27), swing, () => {
		path('M-15 4 V-10 Q-15 -15 -10 -15 H10 Q15 -15 15 -10 V4', null, ink, 6);
		path('M-42 0 H42 Q47 0 47 6 V55 Q47 60 42 60 H-42 Q-47 60 -47 55 V6 Q-47 0 -42 0Z', '#6c3c27');
		path('M-46 5 L-42 24 Q0 33 42 24 L46 5Z', '#945437');
		path('M-6 22 H6 V35 H-6Z', '#ffd175', ink, 2);
	});
}
function draw(choice, t) {
	const k = 1.78,
		mirrored = choice === 13,
		m = mirrored ? 12 : choice;
	c.setTransform(1, 0, 0, 1, 0, 0);
	c.clearRect(0, 0, 1e3, 1e3);
	c.setTransform(mirrored ? -1.78 : k, 0, 0, k, 500, 160);
	c.lineCap = c.lineJoin = 'round';
	if (m >= 14 && m <= 16) {
		[surfScene, chillScene, typingScene][m - 14](t);
		return;
	}
	let S = pose(m, t);
	S.sparkle = sin(t * TAU * 9);
	S.glint = t;
	const lag = (name, read, stiff = 260, damp = 13) => follow(m, name, read, stiff, damp)(t);
	const headY = (p) => p.head[1],
		headX = (p) => p.head[0] + p.tilt * 60;
	let bounce = lag('hy', headY),
		drift = lag('hx', headX);
	let sway = {
		ear: clamp(-bounce * 0.025, -0.35, 0.35),
		tuft: clamp(drift * 0.025 + bounce * 0.01, -0.26, 0.26),
		whisker: clamp(bounce * 0.45, -8, 8),
		tail: clamp(lag('ty', (p) => p.hip[1] + p.rise, 150, 8) * 0.9, -28, 28)
	};
	if (m === 8) {
		drawCash(t, S, sway);
		return;
	}
	let slam = slamState(t, S.slams),
		jolt = slam.hit ** 3 * 5 * sin(slam.age * 34);
	c.translate(0, jolt);
	effectsBehind(m, t, S);
	if (m === 17) snowfall(t, false);
	slamEffects(S, slam);
	c.save();
	let pivot = 426 - 104 * S.air,
		sy = S.sy * S.sx ** -0.5,
		sx = S.sx * S.sy ** -0.62;
	c.translate(S.shake, pivot);
	c.scale(sx, sy);
	c.translate(0, -pivot);
	let feet = legs(S),
		geo = [armGeometry(-1, S, S.arms[0]), null];
	if (m === 7) {
		let rest = restArm(-1, t),
			brim = plus(S.head, -54, -38 - 10 * S.hatLift);
		let shoulder = plus(S.chest, -31, 12 - S.shrugLift[0]);
		let wrist = between(plus(shoulder, ...rest.wrist), brim, S.reach);
		wrist[0] -= 46 * sin(S.reach * pi);
		geo[0] = {
			shoulder,
			wrist,
			control: [
				lerp(shoulder[0] - 24, shoulder[0] - 74, S.reach),
				lerp(shoulder[1] + 48, shoulder[1] + 16, S.reach)
			],
			s: -1,
			A: {
				hand: 'rest',
				angle: lerp(0.12, 2.7, S.reach),
				front: S.reach > 0.5
			}
		};
	}
	geo[1] = armGeometry(1, S, S.arms[1]);
	if (m === 12 && geo[1].A.front) {
		geo[1].soft = true;
		geo[1].shoulder = plus(geo[1].shoulder, 7, 6);
	}
	drawTail(m, t, S, sway);
	let body = torsoPath(S);
	let behind = geo.filter((G) => !G.A.front);
	for (let outer of [true, false]) {
		for (let L of feet)
			limb('M' + L.base + ' Q' + L.knee + ' ' + L.ankle, outer ? ink : fur, outer ? 38 : 32);
		for (let G of geo)
			if (!G.soft)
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
	drawBelly(S);
	if (m === 11) {
		drawVest(S, body);
		drawNecklace(S, clamp(drift * 0.8, -9, 9));
		for (let G of geo)
			if (!G.A.front) {
				taperedEdges(G.shoulder, G.control, G.wrist, 12.5, 0.2);
				limb(quadPoints(G.shoulder, G.control, G.wrist, 0.1, 1), fur, 25);
			}
	}
	for (let L of feet) drawFoot(L, S);
	if (m === 17) drawCoat(S, sway);
	if (m === 0 || m === 1 || m === 5) {
		for (let G of behind)
			if ((G.A.reach || 0) < 0.1 && S.spread < 0.1) {
				let a = between(G.shoulder, G.control, 0.7),
					b = between(G.control, G.wrist, 0.34);
				let p0 = [a[0] - G.s * 13, a[1]],
					p1 = [G.control[0] - G.s * 15, G.control[1]],
					p2 = [b[0] - G.s * 13, b[1]],
					prev = p0;
				for (let i = 1; i <= 18; i++) {
					let u = i / 18,
						next = curvePoint(p0, p1, p2, u);
					path('M' + prev + ' L' + next, null, ink, 2.4 * sin(u * pi) + 0.15);
					prev = next;
				}
			}
	}
	let arms = (G) => {
		if (m === 17) {
			coatSleeve(G);
			return;
		}
		drawArm(G);
		if (m === 7 && G.s > 0)
			briefcase(
				G,
				0.015 * sin(t * TAU - 0.5) +
					clamp(lag('case', (p) => p.arms[1].wrist[0], 120, 7) * -0.05, -0.4, 0.4)
			);
		if (m !== 12) drawHand(G, S);
	};
	geo.filter((G) => !G.A.overHead && !(m === 7 && G.s < 0)).forEach(arms);
	if (m === 12) geo.forEach((G) => drawHand(G, S));
	at(S.head, S.tilt, () => {
		drawFace(m, t, S, sway);
		if (m === 17) earMuffs(S, sway);
		if (m === 11) {
			let n = S.hatNudge;
			at(
				[-3 * n, -39 - 9 * n - clamp(-bounce * 0.5, 0, 6)],
				-0.07 - 0.12 * n + clamp(drift * 0.012, -0.1, 0.1),
				bushHat
			);
		}
		if (m === 9)
			at(
				[0, -40 - clamp(-bounce * 0.7, 0, 9)],
				-0.07 + 0.04 * S.aim + clamp(drift * 0.012, -0.12, 0.12),
				() => {
					c.scale(0.92, 0.92);
					samHat(S, sway);
				}
			);
		if (m === 7) {
			let l = S.hatLift;
			at(
				[-8 * l, -41 - 27 * l + 17 * Math.max(0, S.pitch) * (1 - l)],
				-0.13 - 0.34 * l + clamp(drift * 0.014, -0.15, 0.15),
				fedora
			);
		}
	});
	geo.filter((G) => G.A.overHead || (m === 7 && G.s < 0)).forEach(arms);
	if (m === 17) {
		geo.forEach(coatPaw);
		coatCollar(S);
	}
	S.hands = geo.map((G) => G.wrist);
	effects(m, t, S);
	if (m === 17) {
		let rattle = clamp(Math.abs(S.shake) / 0.8) * 0.45;
		for (let s of [-1, 1])
			strokes(S.chest[0] + s * 80, S.chest[1] + 34, s < 0 ? pi : 0, 1.1, 6, 20, 3, rattle, 3);
		frostBreath(t, S);
		snowfall(t, true);
	}
	c.restore();
}
const MOTIONS = [
	'idle',
	'wave',
	'point',
	'shrug',
	'laugh',
	'jump',
	'worry',
	'hatTip',
	'cashHug',
	'uncleSam',
	'joy',
	'aussie',
	'birdLeft',
	'birdRight',
	'surf',
	'chill',
	'typing',
	'cold'
];
const SIZE = 1e3;
const LOOP_MS = 3e3;
const STILL_AT = 0.3;
function drawOtter(context, motion, progress) {
	const choice = MOTIONS.indexOf(motion);
	if (choice < 0) throw new Error('Unknown otter motion: ' + motion);
	useCanvas(context);
	draw(choice, progress);
}
function playOtter(canvas, motion, { playing = true } = {}) {
	canvas.width = canvas.height = SIZE;
	const context = canvas.getContext('2d');
	const still = !playing || matchMedia('(prefers-reduced-motion: reduce)').matches;
	drawOtter(context, motion, still ? STILL_AT : 0);
	if (still) return () => {};
	let frame = 0,
		started = null;
	const tick = (now) => {
		started ??= now;
		drawOtter(context, motion, ((now - started) % LOOP_MS) / LOOP_MS);
		frame = requestAnimationFrame(tick);
	};
	const watcher = new IntersectionObserver(([entry]) => {
		cancelAnimationFrame(frame);
		if (entry.isIntersecting) frame = requestAnimationFrame(tick);
	});
	watcher.observe(canvas);
	return () => {
		watcher.disconnect();
		cancelAnimationFrame(frame);
	};
}
export { playOtter };
