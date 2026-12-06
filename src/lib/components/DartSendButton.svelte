<script lang="ts" module>
	/*
	 * Dart: a Send button that folds itself into a paper plane and throws it.
	 * Ported to Svelte from "Dart, Paper Plane Send Button", a free piece by
	 * Code and Chill (https://codeandchill.store/components/dart), via 21st.dev.
	 *
	 * The button's own face folds: the top corners drop to a peak, the wings
	 * close about two creases from the nose, the dart turns, draws back and is
	 * thrown over the top-right corner with two speed lines behind it. Then
	 * "Sent" and a tick arrive in the empty seat, and the button drops back in.
	 *
	 * It is a normal submit button. The form's own submit handler runs as usual;
	 * the plane only flies when that handler calls fly() after the send has
	 * really worked, so "Sent" is never shown for something that failed.
	 */

	const D = Math.PI / 180;
	const A = 134 / 334;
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
	const NOSE0 = 28.46 * D;

	type Span = readonly [number, number];
	const T_FOLD: Span = [0, 100];
	const T_CREASE: Span = [183, 533];
	const T_TURN: Span = [383, 650];
	const T_DRAW: Span = [650, 833];
	const T_THROW: Span = [833, 1100];
	const T_FADE: Span = [1017, 1100];
	const T_SENT = 1283;
	const T_WORD: Span = [1283, 1383];
	const T_TICK: Span = [1383, 1533];
	const T_REST = 1533;
	const BACK_GAP = 67;
	const BACK_LEN = 183;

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
	const easeOut = bezier(0.22, 1, 0.36, 1);
	const span = ([a, b]: Span, t: number): number => Math.min(1, Math.max(0, (t - a) / (b - a)));

	interface V {
		x: number;
		y: number;
		z: number;
	}
	const vec = (x: number, y: number, z = 0): V => ({ x, y, z });
	const sub = (a: V, b: V): V => vec(a.x - b.x, a.y - b.y, a.z - b.z);
	const add = (a: V, b: V): V => vec(a.x + b.x, a.y + b.y, a.z + b.z);
	const mul = (a: V, s: number): V => vec(a.x * s, a.y * s, a.z * s);
	const dot = (a: V, b: V): number => a.x * b.x + a.y * b.y + a.z * b.z;
	const cross = (a: V, b: V): V =>
		vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
	const unit = (a: V): V => mul(a, 1 / (Math.hypot(a.x, a.y, a.z) || 1));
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

	const LIGHT = unit(vec(-0.4, -0.62, -0.68));

	interface Pose {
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
	interface Facet {
		flap: boolean;
		pts: [V, V, V];
	}

	function facets({ a1, th, ty, tx, tz, ins }: Pose): Facet[] {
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
		const mk = (fn: (p: V) => V, a: V, b: V, c: V): [V, V, V] => [
			att(fn(a)),
			att(fn(b)),
			att(fn(c))
		];
		return [
			{ flap: true, pts: mk(L, N, TLf, BL) },
			{ flap: true, pts: mk(Rt, N, BR, TRf) },
			{ flap: false, pts: mk(L, N, BL, CL) },
			{ flap: false, pts: mk(Rt, N, CR, BR) }
		];
	}

	function sample(t: number): Pose {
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

	function wakePath(t: number, side: 1 | -1): string {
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
</script>

<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		/** The button's visible text. */
		label?: string;
		/** Accessible name; it should contain the visible label. */
		ariaLabel?: string;
		/** The word that arrives once the plane is gone, also announced. */
		sentLabel?: string;
		/** How long "Sent" holds before the button drops back, in ms. */
		holdMs?: number;
		type?: 'submit' | 'button';
		disabled?: boolean;
		/** Waiting on the send: the button dims and can't be pressed again. */
		busy?: boolean;
		onclick?: (event: MouseEvent) => void;
		/**
		 * Bind this to get the throw: call it once the send has really worked.
		 * It resolves when the button is back in its seat.
		 */
		fly?: () => Promise<void>;
	}
	let {
		label = 'Send',
		ariaLabel,
		sentLabel = 'Sent',
		holdMs = 900,
		type = 'submit',
		disabled = false,
		busy = false,
		onclick,
		fly = $bindable()
	}: Props = $props();

	let state: DartState = $state('idle');
	let announce = $state('');
	let root: HTMLDivElement;
	let button: HTMLButtonElement;
	const slots: (SVGPathElement | undefined)[] = [];
	let wakeA: SVGPathElement;
	let wakeB: SVGPathElement;

	let raf = 0;
	let timer = 0;
	let backAt = T_REST + 900 + BACK_GAP;
	let flying = false;
	let landed: (() => void) | undefined;

	function prop(k: string, v: string): void {
		root.style.setProperty(k, v);
	}

	function paint(t: number): void {
		const s = sample(t);
		const F = facets(s);
		const order = F.map((f, i) => [i, (f.pts[0].z + f.pts[1].z + f.pts[2].z) / 3] as const)
			.sort((a, b) => b[1] - a[1])
			.map((r) => r[0]);
		const c = Math.cos(s.nose - NOSE0);
		const sn = Math.sin(s.nose - NOSE0);
		order.forEach((fi, slot) => {
			const e = slots[slot];
			const f = F[fi];
			if (!e || !f) return;
			const n = cross(sub(f.pts[1], f.pts[0]), sub(f.pts[2], f.pts[0]));
			const l = 0.45 + 0.55 * Math.min(1, Math.abs(dot(unit(n), LIGHT)));
			const d = f.pts.map((p) => {
				const x = p.x * c + p.y * sn + s.x;
				const y = -p.x * sn + p.y * c + s.y;
				return `${x.toFixed(4)} ${y.toFixed(4)}`;
			});
			e.setAttribute('d', `M${d[0]}L${d[1]}L${d[2]}Z`);
			e.style.setProperty('--l', l.toFixed(3));
			e.style.setProperty('stroke-width', (2 * s.ins).toFixed(4));
			e.style.setProperty('opacity', f.flap ? s.flap.toFixed(3) : '1');
		});
		wakeA.setAttribute('d', wakePath(t, 1));
		wakeB.setAttribute('d', wakePath(t, -1));
		prop('--air', s.fade.toFixed(3));
		prop('--word', easeOut(span(T_WORD, t)).toFixed(3));
		prop('--tick', easeOut(span(T_TICK, t)).toFixed(3));
		const back: Span = [backAt, backAt + BACK_LEN];
		prop('--verdict', (1 - span(back, t)).toFixed(3));
		if (t >= backAt) {
			const k = easeOut(span(back, t));
			prop('--drop', (-0.097 * (1 - k)).toFixed(4));
			prop('--btn-in', k.toFixed(3));
		}
	}

	function finish(): void {
		flying = false;
		raf = 0;
		for (const k of ['--word', '--tick', '--verdict', '--air', '--drop', '--btn-in'])
			root.style.removeProperty(k);
		state = 'idle';
		paint(0);
		landed?.();
		landed = undefined;
	}

	/**
	 * Fold the button and throw it. Call once the send has really worked.
	 * Resolves when the button is back in its seat.
	 */
	function throwPlane(): Promise<void> {
		if (flying) return Promise.resolve();
		flying = true;
		backAt = T_REST + Math.max(0, holdMs) + BACK_GAP;
		announce = '';
		const done = new Promise<void>((resolve) => {
			landed = resolve;
		});
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			prop('--word', '1');
			prop('--tick', '1');
			prop('--verdict', '1');
			state = 'sent';
			announce = sentLabel;
			timer = window.setTimeout(finish, Math.max(400, holdMs));
			return done;
		}
		state = 'folding';
		const t0 = performance.now();
		paint(0);
		const tick = (now: number): void => {
			const t = now - t0;
			paint(t);
			if (t >= T_SENT && state === 'folding') {
				state = 'sent';
				announce = sentLabel;
			}
			if (t >= backAt && state === 'sent') state = 'resetting';
			if (t >= backAt + BACK_LEN) {
				finish();
				return;
			}
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return done;
	}

	onMount(() => {
		fly = throwPlane;
		paint(0);
		return () => {
			cancelAnimationFrame(raf);
			clearTimeout(timer);
			landed?.();
		};
	});
</script>

<div class="dt-root" data-state={state} class:busy bind:this={root}>
	<div class="dt-seat">
		<button
			bind:this={button}
			{type}
			class="dt-btn no-glass"
			aria-label={ariaLabel}
			aria-busy={busy || undefined}
			disabled={disabled || busy || state !== 'idle'}
			{onclick}
		>
			<span class="dt-label">{label}</span>
		</button>

		<svg class="dt-air" viewBox="-1.5 -1.9 4.2 2.9" aria-hidden="true" focusable="false">
			<g class="dt-wake">
				<path bind:this={wakeA} />
				<path bind:this={wakeB} />
			</g>
			<g>
				{#each [0, 1, 2, 3] as i (i)}
					<path class="dt-facet" bind:this={slots[i]} />
				{/each}
			</g>
		</svg>

		<span class="dt-verdict" aria-hidden="true">
			<svg class="dt-tick" viewBox="0 0 24 24" focusable="false">
				<path d="M3.4 12.6 9.4 18.4 20.6 5.8" pathLength="100" />
			</svg>
			<span class="dt-word">{sentLabel}</span>
		</span>
	</div>
	<p class="dt-sr" role="status" aria-live="polite">{announce}</p>
</div>

<style>
	.dt-root {
		--u: 62px;
		--w: calc(var(--u) / 0.4012);
		--r: calc(var(--w) * 0.0599);
		--dt-paper: #f5f1e8;
		--dt-paper-lit: #fffdf7;
		--dt-paper-dim: #bdb5a3;
		--dt-ink: #16130e;
		--dt-ease-soft: cubic-bezier(0.4, 0, 0.2, 1);
		/* light page */
		--dt-text: #16130e;
		--dt-accent: #8a5d14;
		--dt-wake: rgba(74, 68, 55, 0.5);
		--dt-drop:
			0 0 0 1px rgba(22, 19, 14, 0.07), 0 1px 2px rgba(60, 45, 20, 0.18),
			0 12px 26px -12px rgba(60, 45, 20, 0.38);
		--dt-drop-hi:
			0 0 0 1px rgba(22, 19, 14, 0.08), 0 1px 2px rgba(60, 45, 20, 0.2),
			0 16px 34px -12px rgba(60, 45, 20, 0.46);
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		align-self: center;
	}
	/* dark page: chosen in settings, or the device's setting when none is chosen */
	:global(:root[data-theme='dark']) .dt-root {
		--dt-text: #f4f1ea;
		--dt-accent: #e6c07f;
		--dt-wake: rgba(255, 253, 247, 0.55);
		--dt-drop:
			0 1px 2px rgba(0, 0, 0, 0.5), 0 12px 26px -10px rgba(0, 0, 0, 0.78),
			0 0 44px -18px rgba(230, 192, 127, 0.5);
		--dt-drop-hi:
			0 1px 2px rgba(0, 0, 0, 0.5), 0 16px 34px -10px rgba(0, 0, 0, 0.8),
			0 0 60px -14px rgba(230, 192, 127, 0.78);
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .dt-root {
			--dt-text: #f4f1ea;
			--dt-accent: #e6c07f;
			--dt-wake: rgba(255, 253, 247, 0.55);
			--dt-drop:
				0 1px 2px rgba(0, 0, 0, 0.5), 0 12px 26px -10px rgba(0, 0, 0, 0.78),
				0 0 44px -18px rgba(230, 192, 127, 0.5);
			--dt-drop-hi:
				0 1px 2px rgba(0, 0, 0, 0.5), 0 16px 34px -10px rgba(0, 0, 0, 0.8),
				0 0 60px -14px rgba(230, 192, 127, 0.78);
		}
	}

	.dt-seat {
		position: relative;
		width: var(--w);
		height: var(--u);
	}

	.dt-btn {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--r);
		cursor: pointer;
		font: inherit;
		color: var(--dt-ink);
		-webkit-tap-highlight-color: transparent;
		background: linear-gradient(180deg, var(--dt-paper-lit) 0%, var(--dt-paper) 52%, #ece6d9 100%);
		box-shadow:
			0 1px 0 0 rgba(255, 255, 255, 0.85) inset,
			0 -1px 0 0 rgba(22, 19, 14, 0.07) inset,
			var(--dt-drop);
		transition:
			box-shadow 0.26s var(--dt-ease-soft),
			opacity 0.2s linear;
	}
	.dt-btn:disabled {
		cursor: default;
	}
	.dt-root[data-state='idle'] .dt-btn:disabled {
		opacity: 0.5;
	}
	.dt-root.busy[data-state='idle'] .dt-btn:disabled {
		opacity: 0.75;
	}
	@media (hover: hover) {
		.dt-root[data-state='idle'] .dt-btn:not(:disabled):hover {
			box-shadow:
				0 1px 0 0 rgba(255, 255, 255, 0.95) inset,
				0 -1px 0 0 rgba(22, 19, 14, 0.07) inset,
				var(--dt-drop-hi);
		}
	}
	.dt-btn:focus-visible {
		outline: 2px solid var(--dt-accent);
		outline-offset: 4px;
	}
	.dt-label {
		font-weight: 600;
		font-size: calc(var(--u) * 0.29);
		letter-spacing: -0.012em;
		color: var(--dt-ink);
		transition: opacity 0.1s linear;
	}

	.dt-root[data-state='folding'] .dt-btn,
	.dt-root[data-state='sent'] .dt-btn {
		opacity: 0;
		pointer-events: none;
		transition: none;
	}
	.dt-root:not([data-state='idle']) .dt-label {
		opacity: 0;
	}
	.dt-root[data-state='resetting'] .dt-btn {
		opacity: var(--btn-in, 1);
		transform: translateY(calc(var(--drop, 0) * var(--u)));
		transition: none;
	}

	.dt-air {
		position: absolute;
		left: calc(50% - 1.5 * var(--w));
		top: calc(50% - 1.9 * var(--w));
		width: calc(4.2 * var(--w));
		height: calc(2.9 * var(--w));
		overflow: visible;
		pointer-events: none;
		opacity: 0;
	}
	.dt-root[data-state='folding'] .dt-air {
		opacity: var(--air, 1);
	}
	.dt-facet {
		--l: 0.7;
		fill: color-mix(in oklab, var(--dt-paper-lit) calc(var(--l) * 100%), var(--dt-paper-dim));
		stroke: color-mix(in oklab, var(--dt-paper-lit) calc(var(--l) * 100%), var(--dt-paper-dim));
		stroke-width: 0.026;
		stroke-linejoin: round;
		paint-order: stroke fill;
	}
	.dt-wake path {
		fill: none;
		stroke: var(--dt-wake);
		stroke-width: 0.023;
		stroke-linecap: round;
		opacity: 0.5;
	}

	.dt-verdict {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: calc(var(--u) * 0.26);
		opacity: 0;
		pointer-events: none;
	}
	.dt-root[data-state='sent'] .dt-verdict,
	.dt-root[data-state='resetting'] .dt-verdict {
		opacity: var(--verdict, 1);
	}
	.dt-tick {
		width: calc(var(--u) * 0.3);
		height: calc(var(--u) * 0.3);
		overflow: visible;
		flex: none;
	}
	.dt-tick path {
		fill: none;
		stroke: var(--dt-accent);
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 100;
		stroke-dashoffset: calc(100 - var(--tick, 0) * 100);
		opacity: calc(var(--tick, 0) * 6);
	}
	.dt-word {
		font-weight: 600;
		font-size: calc(var(--u) * 0.29);
		letter-spacing: -0.012em;
		color: var(--dt-text);
		transform: translateX(calc(var(--w) * -0.051 * (1 - var(--word, 0))));
		opacity: var(--word, 0);
	}

	.dt-sr {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@media (forced-colors: active) {
		.dt-btn {
			background: ButtonFace;
			border: 1px solid ButtonText;
			box-shadow: none;
		}
		.dt-label {
			color: ButtonText;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dt-air {
			display: none;
		}
		.dt-root[data-state] .dt-btn,
		.dt-root[data-state] .dt-verdict {
			transition: opacity 0.18s linear;
		}
		.dt-word {
			transform: none;
		}
		.dt-tick path {
			stroke-dashoffset: 0;
		}
	}
</style>
