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
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import {
		BACK_GAP,
		BACK_LEN,
		LIGHT,
		NOSE0,
		T_REST,
		T_SENT,
		T_TICK,
		T_WORD,
		cross,
		dot,
		easeOut,
		facets,
		sample,
		span,
		sub,
		unit,
		wakePath,
		type DartState,
		type Span
	} from '#lib/ui/dart.ts';

	interface Props {
		/** The button's visible text. */
		label?: string;
		/** Accessible name; it should contain the visible label. */
		ariaLabel?: string;
		/** The word that arrives once the plane is gone, also announced. */
		sentLabel?: string;
		/** How long "Sent" holds before the button drops back, in ms. */
		holdMs?: number;
		/** Off when the form gives way to a confirmation: "Sent" stays and the button never drops back. */
		reseat?: boolean;
		type?: 'submit' | 'button';
		disabled?: boolean;
		/** Waiting on the send: the button dims and can't be pressed again. */
		busy?: boolean;
		onclick?: (event: MouseEvent) => void;
		/**
		 * Bind this to get the throw: call it once the send has really worked.
		 * It resolves when the button is back in its seat, or after "Sent" without reseat.
		 */
		fly?: () => Promise<void>;
	}
	let {
		label = 'Send',
		ariaLabel,
		sentLabel = 'Sent',
		holdMs = 900,
		reseat = true,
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
		if (!reseat) {
			landed?.();
			landed = undefined;
			return;
		}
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
			const t = reseat ? now - t0 : Math.min(now - t0, backAt);
			paint(t);
			if (t >= T_SENT && state === 'folding') {
				state = 'sent';
				announce = sentLabel;
			}
			if (t >= backAt && !reseat) {
				finish();
				return;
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

		<svg class="dt-air" viewBox="-0.5 -0.2006 1 0.4012" aria-hidden="true" focusable="false">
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

	/* The box is only the seat; the plane paints outside it, so it never adds scrollable width. */
	.dt-air {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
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
