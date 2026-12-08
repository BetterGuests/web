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
const blinkAt = (t, at) => spline(t, at, 0, at + 0.018, 1, at + 0.03, 1, at + 0.065, 0);
const TRIGGER = 0.85;
const SETTLE = 250;
const CANCEL = 300;
const SHORTEST_LOAD = 700;
const CELEBRATE = 700;
const CLOSE = 350;
const LOOP_MS = 3e3;
const ease = (u) => 1 - (1 - clamp(u)) ** 3;
function createPull({ refresh, now = () => performance.now() }) {
	let stage = 'idle',
		pull = 0,
		from = 0,
		since = 0,
		finished = false,
		failed = false;
	const enter = (next) => {
		stage = next;
		from = pull;
		since = now();
	};
	const busy = () => stage === 'loading' || stage === 'done';
	return {
		get stage() {
			return stage;
		},
		get pull() {
			return pull;
		},
		drag(reach) {
			if (busy()) return;
			stage = 'drag';
			const wanted = Math.max(0, reach);
			pull = wanted <= 1 ? wanted : 1 + 0.12 * (1 - Math.exp(-(wanted - 1) * 3));
		},
		release() {
			if (stage !== 'drag') return;
			if (pull < TRIGGER) {
				enter('cancel');
				return;
			}
			enter('loading');
			finished = failed = false;
			new Promise((resolve) => resolve(refresh())).then(
				() => {
					finished = true;
				},
				() => {
					finished = failed = true;
				}
			);
		},
		frame() {
			if (stage === 'idle') return null;
			const time = now(),
				age = time - since,
				clock = (time / LOOP_MS) % 1;
			if (stage === 'loading' && finished && age >= SHORTEST_LOAD)
				enter(failed ? 'cancel' : 'done');
			if (stage === 'drag')
				return {
					pull,
					spin: 0,
					done: 0,
					clock
				};
			if (stage === 'loading') {
				pull = lerp(from, 1, ease(age / SETTLE));
				return {
					pull,
					spin: smooth(0, 200, age),
					done: 0,
					clock: (age / LOOP_MS) % 1
				};
			}
			const elapsed = time - since;
			if (stage === 'done') {
				pull = from * (1 - ease((elapsed - CELEBRATE) / CLOSE));
				if (elapsed >= 1050) stage = 'idle';
				return {
					pull,
					spin: 0,
					done: smooth(0, 120, elapsed),
					clock
				};
			}
			pull = from * (1 - ease(elapsed / CANCEL));
			if (elapsed >= CANCEL) stage = 'idle';
			return {
				pull,
				spin: 0,
				done: 0,
				clock
			};
		}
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
const SEAL =
	'M12 2.9L14.045 4.369 16.55 4.119 17.586 6.414 19.881 7.45 19.631 9.955 21.1 12 19.631 14.045 19.881 16.55 17.586 17.586 16.55 19.881 14.045 19.631 12 21.1 9.955 19.631 7.45 19.881 6.414 17.586 4.119 16.55 4.369 14.045 2.9 12 4.369 9.955 4.119 7.45 6.414 6.414 7.45 4.119 9.955 4.369Z';
function pawOnEdge(x, y, arrive, lean) {
	if (arrive < 0.08) return;
	let grow = 1.7 * (arrive + 0.3 * sin(arrive * pi));
	at([x, y - 13], lean, () => {
		c.scale(grow, grow);
		path('M-14 -3 C-17 -25 17 -25 14 -3Z', fur, null);
		restPaw();
		path('M-12.5 -9 L-12.5 -3 L-8 3 L-4 -3 L0 4 L4.5 -3 L9 3 L12.5 -3 L12.5 -9Z', fur, null);
		path('M-14 -4 C-17 -25 17 -25 14 -4', null, ink, 2.8);
	});
}
function sealSpinner(x, y, amount, clock) {
	if (amount <= 0) return;
	at([x, y], 0, () => {
		c.scale(amount, amount);
		at([0, 0], clock * TAU * 4, () => {
			c.scale(2, 2);
			c.translate(-12, -12);
			c.fillStyle = '#EA580C';
			c.fill(new Path2D(SEAL));
		});
		c.lineCap = 'butt';
		c.lineJoin = 'miter';
		path('M-8 0 L-2.5 5.5 L8.5 -6', null, '#ffffff', 3.4);
	});
}
function peekHead(edge, { pull, spin, done, clock }) {
	let q = clock * TAU;
	let rise = spline(pull, 0, 128, 0.18, 92, 0.34, 50, 0.58, 44, 0.82, -24, 1, -42, 1.12, -48);
	let hop = 6 * Math.max(0, sin(q * 8)) * spin;
	let scan = sin(q * 5) * spin,
		happy = Math.max(done, pull > 1.02 ? 1 : 0);
	let nervous = smooth(0.3, 0.4, pull) * (1 - smooth(0.62, 0.75, pull));
	mascotHead(
		[0, edge + rise - hop],
		0.1 * scan + 0.06 * done,
		1.45,
		clock,
		sin(q * 8) * (spin + 0.2),
		{
			yaw: 0.5 * scan,
			pitch: -0.05 * happy,
			gaze: [nervous * sin(q * 14) + scan, spin ? -0.3 : 0],
			wide: 0.55 * nervous,
			joy: happy > 0.5 && done < 0.5 ? 1 : 0,
			wink: done > 0.5 ? 1 : 0,
			mouth: 0.62 * smooth(0.78, 1, pull) * (1 - spin * 0.4) + 0.2 * done,
			brow: [3 + 5 * nervous + 3 * done, 3 + 5 * nervous],
			blink: Math.max(blinkAt(clock, 0.15), blinkAt(clock, 0.52), blinkAt(clock, 0.62))
		}
	);
}
function peekPaws(edge, pull) {
	pawOnEdge(-112, edge, smooth(0.46, 0.64, pull), 0.1);
	pawOnEdge(112, edge, smooth(0.54, 0.72, pull), -0.1);
}
export { createPull, peekHead, peekPaws, sealSpinner, useCanvas };
