/*
 * The paper plane behind DartSendButton: the fold, the throw and the timeline.
 * Ported from "Dart, Paper Plane Send Button", a free piece by Code and Chill
 * (https://codeandchill.store/components/dart). Sizes are in button widths,
 * x right, y down, origin at the button's centre; times are ms from the press.
 */

const D = Math.PI / 180;
export const A = 134 / 334;
const RAD = 20 / 334;
const h = A / 2;
const SPLAY = 13.5 * D;
const CXo = 2 * h * Math.tan(SPLAY);
const A1 = 90 * D;
const TH_MID = 52.95 * D;
const TH_END = 83.1 * D;
const TY_END = 28.1 * D;
const TX_END = -40.0 * D;
const TZ_END = 104.2 * D;
const TURN_DX = -0.1658;
const TURN_DY = 0.0783;
export const NOSE0 = 28.46 * D;

export type Span = readonly [number, number];
export const T_FOLD: Span = [0, 100];
const T_CREASE: Span = [183, 533];
const T_TURN: Span = [383, 650];
const T_DRAW: Span = [650, 833];
export const T_THROW: Span = [833, 1100];
export const T_FADE: Span = [1017, 1100];
export const T_SENT = 1283;
export const T_WORD: Span = [1283, 1383];
export const T_TICK: Span = [1383, 1533];
export const T_REST = 1533;
export const BACK_GAP = 67;
export const BACK_LEN = 183;

const DRAW_X = -0.3545;
const DRAW_Y = 0.2739 * A;
const V_X = 7.918;
const V_Y = -2.954;
const ACC_Y = -7.032 * 2;
const REL_X = -0.4341;
const REL_Y = 0.2836 * A;
const WAKE_LAG = 0.095;
const WAKE_SEP = 0.105;

type Ease = (t: number) => number;
function bezier(x1: number, y1: number, x2: number, y2: number): Ease {
	return (t) => {
		if (t <= 0) return 0;
		if (t >= 1) return 1;
		let u = t;
		for (let i = 0; i < 8; i++) {
			const x = 3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u * u * x2 + u ** 3 - t;
			const d = 3 * (1 - u) ** 2 * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2);
			if (Math.abs(d) < 1e-6) break;
			u = Math.min(1, Math.max(0, u - x / d));
		}
		const y = 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u * u * y2 + u ** 3;
		return Math.min(1, Math.max(0, y));
	};
}
const easeFold = bezier(0, 0.197, 0, 0.582);
const easeCrease = bezier(0, 0.108, 0.369, 1.051);
const easeTurn = bezier(1, 1.059, 0.988, 0.55);
const easeDrawX = bezier(0.725, 0.681, 0.969, 0.997);
const easeDrawY = bezier(0.15, 0.24, 0.603, 0.838);
export const easeOut = bezier(0.22, 1, 0.36, 1);
export const span = ([a, b]: Span, t: number): number =>
	Math.min(1, Math.max(0, (t - a) / (b - a)));

export interface V {
	x: number;
	y: number;
	z: number;
}
const vec = (x: number, y: number, z = 0): V => ({ x, y, z });
export const sub = (a: V, b: V): V => vec(a.x - b.x, a.y - b.y, a.z - b.z);
const add = (a: V, b: V): V => vec(a.x + b.x, a.y + b.y, a.z + b.z);
const mul = (a: V, s: number): V => vec(a.x * s, a.y * s, a.z * s);
export const dot = (a: V, b: V): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: V, b: V): V =>
	vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const unit = (a: V): V => mul(a, 1 / (Math.hypot(a.x, a.y, a.z) || 1));
function rotAxis(p: V, o: V, u: V, ang: number): V {
	const d = sub(p, o);
	const c = Math.cos(ang);
	const s = Math.sin(ang);
	return add(o, add(add(mul(d, c), mul(cross(u, d), s)), mul(u, dot(u, d) * (1 - c))));
}
const rotZ = (p: V, a: number): V =>
	vec(p.x * Math.cos(a) - p.y * Math.sin(a), p.x * Math.sin(a) + p.y * Math.cos(a), p.z);
const rotX = (p: V, a: number): V =>
	vec(p.x, p.y * Math.cos(a) - p.z * Math.sin(a), p.y * Math.sin(a) + p.z * Math.cos(a));
const rotY = (p: V, a: number): V =>
	vec(p.x * Math.cos(a) + p.z * Math.sin(a), p.y, -p.x * Math.sin(a) + p.z * Math.cos(a));

export const LIGHT = unit(vec(-0.4, -0.62, -0.68));

export interface Pose {
	a1: number;
	th: number;
	ty: number;
	tx: number;
	tz: number;
	ins: number;
	x: number;
	y: number;
	nose: number;
	flap: number;
	fade: number;
}
export interface Facet {
	flap: boolean;
	pts: [V, V, V];
}

export function facets({ a1, th, ty, tx, tz, ins }: Pose): Facet[] {
	const N = vec(0, -h + ins);
	const TL = vec(-0.5 + ins, -h + ins);
	const TR = vec(0.5 - ins, -h + ins);
	const BL = vec(-0.5 + ins, h - ins);
	const BR = vec(0.5 - ins, h - ins);
	const CL = vec(CXo, h - ins);
	const CR = vec(-CXo, h - ins);
	const uL = unit(sub(BL, N));
	const uR = unit(sub(BR, N));
	const wL = unit(sub(CL, N));
	const wR = unit(sub(CR, N));
	const TLf = rotAxis(TL, N, uL, -a1);
	const TRf = rotAxis(TR, N, uR, a1);
	const L = (p: V): V => rotAxis(p, N, wL, -th);
	const Rt = (p: V): V => rotAxis(p, N, wR, th);
	const att = (p: V): V => rotZ(rotX(rotY(p, ty), tx), tz);
	const mk = (fn: (p: V) => V, a: V, b: V, c: V): [V, V, V] => [att(fn(a)), att(fn(b)), att(fn(c))];
	return [
		{ flap: true, pts: mk(L, N, TLf, BL) },
		{ flap: true, pts: mk(Rt, N, BR, TRf) },
		{ flap: false, pts: mk(L, N, BL, CL) },
		{ flap: false, pts: mk(Rt, N, CR, BR) }
	];
}

export function sample(t: number): Pose {
	const a1 = easeFold(span(T_FOLD, t)) * A1;
	const ins = RAD * (1 - Math.min(1, a1 / (32 * D)));
	const kCrease = easeCrease(span(T_CREASE, t));
	const kTurn = easeTurn(span(T_TURN, t));
	const th = TH_MID * kCrease + (TH_END - TH_MID) * kTurn;
	let x = TURN_DX * kTurn;
	let y = TURN_DY * kTurn;
	let nose = NOSE0;
	if (t >= T_DRAW[0]) {
		const k = span(T_DRAW, t);
		x = TURN_DX + DRAW_X * easeDrawX(k);
		y = TURN_DY + DRAW_Y * easeDrawY(k);
		nose = NOSE0 + (20.7 * D - NOSE0) * k;
	}
	if (t >= T_THROW[0]) {
		const s = (t - T_THROW[0]) / 1000;
		x = REL_X + V_X * s;
		y = REL_Y + V_Y * s + 0.5 * ACC_Y * s * s;
		nose = Math.atan2(-(V_Y + ACC_Y * s), V_X);
	}
	return {
		a1,
		th,
		ins,
		x,
		y,
		nose,
		ty: TY_END * kTurn,
		tx: TX_END * kTurn,
		tz: TZ_END * kTurn,
		flap: 1 - Math.min(1, th / (20 * D)),
		fade: 1 - span(T_FADE, t)
	};
}

export function wakePath(t: number, side: 1 | -1): string {
	if (t < T_THROW[0]) return '';
	const pts: string[] = [];
	for (let i = 0; i <= 10; i++) {
		const s = (t - T_THROW[0]) / 1000 - WAKE_LAG * (i / 10);
		if (s < 0) break;
		const x = REL_X + V_X * s;
		const y = REL_Y + V_Y * s + 0.5 * ACC_Y * s * s;
		const a = Math.atan2(-(V_Y + ACC_Y * s), V_X);
		const px = x - Math.sin(a) * WAKE_SEP * side - Math.cos(a) * 0.16;
		const py = y - Math.cos(a) * WAKE_SEP * side + Math.sin(a) * 0.16;
		pts.push(`${px.toFixed(4)} ${py.toFixed(4)}`);
	}
	return pts.length < 3 ? '' : `M${pts.join('L')}`;
}

export type DartState = 'idle' | 'folding' | 'sent' | 'resetting';
