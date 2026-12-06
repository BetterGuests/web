<script lang="ts">
	/*
	 * A photo redrawn as a grid of tiny shaded voxels with a shimmer moving
	 * through it, after the "Harmal Singh" ASCII look on 21st.dev
	 * (renderMode "voxel"). Drawn straight into a pixel buffer each frame, then
	 * layered with bloom, scan lines, film grain, a light glitch and a vignette.
	 * With reduced motion it draws one still frame.
	 */
	import { onMount } from 'svelte';

	interface Props {
		src: string;
		alt?: string;
		/** A solid color behind a cut-out picture, as "#rrggbb". */
		background?: string;
		/** Draw the picture in grays only. */
		mono?: boolean;
		/**
		 * "cover" fills the canvas with the picture. "contain" fits a cut-out
		 * picture to the right half on wide screens and the top on narrow ones.
		 */
		fit?: 'cover' | 'contain';
		/** With "contain" on wide screens, which half the picture sits in. */
		side?: 'left' | 'right';
	}
	let { src, alt = '', background, mono = false, fit = 'cover', side = 'right' }: Props = $props();

	function hex(color: string | undefined): [number, number, number] | undefined {
		const m = color ? /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color) : null;
		return m
			? [parseInt(m[1] ?? '0', 16), parseInt(m[2] ?? '0', 16), parseInt(m[3] ?? '0', 16)]
			: undefined;
	}

	// The recipe's settings.
	const CELL = 4;
	const BACKGROUND = [10, 11, 16] as const; // bgMode "solid"
	const BG_OPACITY = 0.9;
	const BRIGHTNESS = -23; // -100..100
	const CONTRAST = 1.15; // 115%
	const EDGE = 0.86; // edgeEmphasis 86
	const TONE_X = 0.5876; // toneCurve midpoint
	const TONE_Y = 0.6159;
	const SHIMMER_SPEED = 0.32;
	const SHIMMER_STRENGTH = 0.36;
	const VIGNETTE = 0.38;
	const SCAN_LINES = 0.4;
	const BLOOM = 0.25;
	const GRAIN = 0.3;
	const GLITCH = 0.2;

	let canvas: HTMLCanvasElement;

	function tone(v: number): number {
		// A soft curve through (0,0), the recipe's midpoint, and (1,1).
		const mx = TONE_X;
		const my = TONE_Y;
		return v < mx ? (v / mx) * my : my + ((v - mx) / (1 - mx)) * (1 - my);
	}

	onMount(() => {
		const ctx = canvas.getContext('2d', { alpha: false });
		if (!ctx) return;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		// A cut-out on a solid color: keep it bright and clean, like a print.
		const soft = background !== undefined;
		const photo = new Image();
		photo.decoding = 'async';
		photo.src = src;

		let cols = 0;
		let rows = 0;
		let width = 0;
		let height = 0;
		let lum = new Float32Array(0);
		let rgb = new Uint8ClampedArray(0);
		let edge = new Float32Array(0);
		let frame: ImageData | undefined;
		let grain: HTMLCanvasElement | undefined;
		let glow: HTMLCanvasElement | undefined;
		let cells: HTMLCanvasElement | undefined;
		let cellCtx: CanvasRenderingContext2D | null = null;
		let faces: HTMLCanvasElement | undefined;
		let raf = 0;
		let start = performance.now();
		let glitchUntil = 0;
		let glitchRows: [number, number, number][] = [];

		function sample(): void {
			const rect = canvas.getBoundingClientRect();
			width = Math.max(CELL, Math.round(rect.width / CELL) * CELL);
			height = Math.max(CELL, Math.round(rect.height / CELL) * CELL);
			canvas.width = width;
			canvas.height = height;
			cols = width / CELL;
			rows = height / CELL;

			// Draw the photo covering the grid, one pixel per cell, to average each cell.
			const small = document.createElement('canvas');
			small.width = cols;
			small.height = rows;
			const s = small.getContext('2d', { willReadFrequently: true });
			if (!s || !photo.naturalWidth) return;
			if (mono) s.filter = 'grayscale(1)';
			if (fit === 'contain') {
				// Wide: one half (see side). Narrow: the top half. Either way, a little margin.
				const wide = cols > rows * 1.1;
				const box = wide
					? {
							x: side === 'left' ? cols * 0.04 : cols * 0.5,
							y: rows * 0.08,
							w: cols * 0.46,
							h: rows * 0.84
						}
					: { x: cols * 0.08, y: rows * 0.04, w: cols * 0.84, h: rows * 0.46 };
				const scale = Math.min(box.w / photo.naturalWidth, box.h / photo.naturalHeight);
				const w = photo.naturalWidth * scale;
				const h = photo.naturalHeight * scale;
				s.drawImage(photo, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
			} else {
				const scale = Math.max(cols / photo.naturalWidth, rows / photo.naturalHeight);
				const w = photo.naturalWidth * scale;
				const h = photo.naturalHeight * scale;
				s.drawImage(photo, (cols - w) / 2, (rows - h) / 2, w, h);
			}
			const fill = hex(background);
			const data = s.getImageData(0, 0, cols, rows).data;

			lum = new Float32Array(cols * rows);
			rgb = new Uint8ClampedArray(cols * rows * 3);
			for (let i = 0; i < cols * rows; i++) {
				let r = data[i * 4] ?? 0;
				let g = data[i * 4 + 1] ?? 0;
				let b = data[i * 4 + 2] ?? 0;
				// brightness, then contrast (a picture on a solid color is used as it is)
				if (!fill) {
					r = (r + BRIGHTNESS * 2.55 - 128) * CONTRAST + 128;
					g = (g + BRIGHTNESS * 2.55 - 128) * CONTRAST + 128;
					b = (b + BRIGHTNESS * 2.55 - 128) * CONTRAST + 128;
				}
				// A cut-out picture sits on the solid color.
				if (fill) {
					const a = (data[i * 4 + 3] ?? 255) / 255;
					r = fill[0] * (1 - a) + Math.min(255, Math.max(0, r)) * a;
					g = fill[1] * (1 - a) + Math.min(255, Math.max(0, g)) * a;
					b = fill[2] * (1 - a) + Math.min(255, Math.max(0, b)) * a;
				}
				rgb[i * 3] = r;
				rgb[i * 3 + 1] = g;
				rgb[i * 3 + 2] = b;
				lum[i] = tone(Math.min(1, Math.max(0, (0.299 * r + 0.587 * g + 0.114 * b) / 255)));
			}
			// Edge emphasis: a Sobel pass on luminance.
			edge = new Float32Array(cols * rows);
			for (let y = 1; y < rows - 1; y++) {
				for (let x = 1; x < cols - 1; x++) {
					const at = (dx: number, dy: number): number => lum[(y + dy) * cols + x + dx];
					const gx = -at(-1, -1) - 2 * at(-1, 0) - at(-1, 1) + at(1, -1) + 2 * at(1, 0) + at(1, 1);
					const gy = -at(-1, -1) - 2 * at(0, -1) - at(1, -1) + at(-1, 1) + 2 * at(0, 1) + at(1, 1);
					edge[y * cols + x] = Math.min(1, Math.hypot(gx, gy));
				}
			}
			cells = document.createElement('canvas');
			cells.width = cols;
			cells.height = rows;
			cellCtx = cells.getContext('2d');
			frame = new ImageData(cols, rows);

			// The voxel faces, drawn once: lit top and left, shaded right and bottom, a dark seam.
			// On a solid color the seams are a light neutral shadow, so the picture keeps its own color.
			const [br, bgc, bb] = fill ? [0, 0, 0] : BACKGROUND;
			const tile = document.createElement('canvas');
			tile.width = CELL;
			tile.height = CELL;
			const tc = tile.getContext('2d');
			faces = document.createElement('canvas');
			faces.width = width;
			faces.height = height;
			const fc = faces.getContext('2d');
			if (tc && fc) {
				tc.fillStyle = `rgba(255,255,255,${fill ? 0.16 : 0.28})`;
				tc.fillRect(0, 0, CELL - 1, 1);
				tc.fillRect(0, 1, 1, CELL - 2);
				tc.fillStyle = `rgba(0,0,0,${fill ? 0.12 : 0.38})`;
				tc.fillRect(CELL - 2, 1, 1, CELL - 2);
				tc.fillRect(1, CELL - 2, CELL - 3, 1);
				tc.fillStyle = `rgba(${br},${bgc},${bb},${fill ? 0.22 : BG_OPACITY})`;
				tc.fillRect(CELL - 1, 0, 1, CELL);
				tc.fillRect(0, CELL - 1, CELL, 1);
				const pattern = fc.createPattern(tile, 'repeat');
				if (pattern) {
					fc.fillStyle = pattern;
					fc.fillRect(0, 0, width, height);
				}
			}
			glow = document.createElement('canvas');
			glow.width = Math.max(1, Math.round(width / 10));
			glow.height = Math.max(1, Math.round(height / 10));

			// A tile of film grain, reused at random offsets.
			grain = document.createElement('canvas');
			grain.width = 256;
			grain.height = 256;
			const gctx = grain.getContext('2d');
			if (gctx) {
				const noise = gctx.createImageData(256, 256);
				for (let i = 0; i < noise.data.length; i += 4) {
					const v = Math.random() * 255;
					noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = v;
					noise.data[i + 3] = 255;
				}
				gctx.putImageData(noise, 0, 0);
			}
		}

		function draw(now: number): void {
			if (!frame) return;
			const t = ((now - start) / 1000) * SHIMMER_SPEED;
			const px = frame.data;
			for (let cy = 0; cy < rows; cy++) {
				for (let cx = 0; cx < cols; cx++) {
					const i = cy * cols + cx;
					// Shimmer: a soft diagonal band of light sweeping across.
					const band = Math.sin((cx + cy * 0.6) * 0.045 - t * 6.2);
					const shimmer = 1 + SHIMMER_STRENGTH * Math.pow(Math.max(0, band), 6);
					const base = lum[i] ?? 0;
					const e = edge[i] ?? 0;
					const l = Math.min(1, base + e * EDGE * (soft ? 0 : 0.6)) * shimmer;
					const k = base > 0 ? l / base : 0;
					const r = Math.min(255, rgb[i * 3] * k + edge[i] * EDGE * (soft ? 0 : 60) * shimmer);
					const g = Math.min(255, rgb[i * 3 + 1] * k + edge[i] * EDGE * (soft ? 0 : 60) * shimmer);
					const b = Math.min(255, rgb[i * 3 + 2] * k + edge[i] * EDGE * (soft ? 0 : 60) * shimmer);
					const o = i * 4;
					px[o] = r;
					px[o + 1] = g;
					px[o + 2] = b;
					px[o + 3] = 255;
				}
			}
			// One color per cell, stretched up crisp, then the voxel faces laid over it.
			cellCtx?.putImageData(frame, 0, 0);
			ctx.imageSmoothingEnabled = false;
			if (cells) ctx.drawImage(cells, 0, 0, width, height);
			if (faces) ctx.drawImage(faces, 0, 0);

			// Glitch: now and then, a few rows slip sideways for a moment.
			if (!still) {
				if (now > glitchUntil && Math.random() < GLITCH * 0.03) {
					glitchUntil = now + 90 + Math.random() * 140;
					glitchRows = Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => [
						Math.floor(Math.random() * height),
						4 + Math.floor(Math.random() * 24),
						(Math.random() - 0.5) * 40 * GLITCH * 2
					]);
				}
				if (now < glitchUntil) {
					for (const [y, h, dx] of glitchRows)
						ctx.drawImage(canvas, 0, y, width, h, dx, y, width, h);
				}
			}

			// Bloom: shrink the frame and stretch it back up (a cheap blur), added as light.
			if (glow) {
				const gl = glow.getContext('2d');
				if (gl) {
					gl.clearRect(0, 0, glow.width, glow.height);
					gl.drawImage(canvas, 0, 0, glow.width, glow.height);
					ctx.save();
					ctx.globalCompositeOperation = 'lighter';
					ctx.globalAlpha = BLOOM * (soft ? 0 : 0.6);
					ctx.imageSmoothingEnabled = true;
					ctx.drawImage(glow, 0, 0, width, height);
					ctx.restore();
				}
			}

			// Scan lines.
			ctx.fillStyle = `rgba(0,0,0,${SCAN_LINES * (soft ? 0.12 : 0.35)})`;
			for (let y = 0; y < height; y += 3) ctx.fillRect(0, y, width, 1);

			// Film grain.
			if (grain) {
				ctx.save();
				ctx.globalAlpha = GRAIN * 0.18;
				ctx.globalCompositeOperation = 'overlay';
				const ox = Math.floor(Math.random() * 256);
				const oy = Math.floor(Math.random() * 256);
				for (let y = -oy; y < height; y += 256)
					for (let x = -ox; x < width; x += 256) ctx.drawImage(grain, x, y);
				ctx.restore();
			}

			// Vignette.
			const v = ctx.createRadialGradient(
				width / 2,
				height / 2,
				Math.min(width, height) * 0.25,
				width / 2,
				height / 2,
				Math.hypot(width, height) / 2
			);
			v.addColorStop(0, 'rgba(0,0,0,0)');
			v.addColorStop(1, `rgba(0,0,0,${VIGNETTE * (soft ? 0.7 : 1.6)})`);
			ctx.fillStyle = v;
			ctx.fillRect(0, 0, width, height);
		}

		let last = 0;
		function loop(now: number): void {
			// About 30 frames a second is plenty for a shimmer.
			if (now - last > 33) {
				last = now;
				draw(now);
			}
			raf = requestAnimationFrame(loop);
		}

		function begin(): void {
			sample();
			start = performance.now();
			if (still) draw(start);
			else raf = requestAnimationFrame(loop);
		}

		const resize = new ResizeObserver(() => {
			cancelAnimationFrame(raf);
			if (photo.complete && photo.naturalWidth) begin();
		});
		photo.onload = () => {
			resize.observe(canvas);
		};

		const visibility = (): void => {
			cancelAnimationFrame(raf);
			if (!document.hidden && !still && frame) raf = requestAnimationFrame(loop);
		};
		document.addEventListener('visibilitychange', visibility);

		return () => {
			cancelAnimationFrame(raf);
			resize.disconnect();
			document.removeEventListener('visibilitychange', visibility);
		};
	});
</script>

<canvas
	bind:this={canvas}
	class="ascii-voxel"
	role={alt ? 'img' : undefined}
	aria-label={alt || undefined}
	aria-hidden={alt ? undefined : 'true'}
></canvas>

<style>
	.ascii-voxel {
		display: block;
		width: 100%;
		height: 100%;
		image-rendering: pixelated;
		background: rgb(10 11 16);
	}
</style>
