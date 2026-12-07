import { ISLAND_HALF, PERCHES } from './rules.ts';

/** The sunset lake and the floating island, painted once and then reused every frame. */

const SKY = [
	'#2a1a4f',
	'#4a2268',
	'#7d2d78',
	'#b83b70',
	'#e8584f',
	'#f98a3c',
	'#ffbf4d',
	'#ffe389'
];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function sheet(wide: number, tall: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
	const canvas = document.createElement('canvas');
	canvas.width = wide;
	canvas.height = tall;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('This browser cannot draw the game');
	return [canvas, ctx];
}

/** A repeatable 0–1 value, so the scenery looks the same on every visit. */
function grain(x: number, y = 0): number {
	const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
	return value - Math.floor(value);
}

function paintSky(wide: number, tall: number, horizon: number): HTMLCanvasElement {
	const [canvas, ctx] = sheet(wide, tall);
	for (let y = 0; y < horizon; y++) {
		const at = (y / horizon) * (SKY.length - 1);
		for (let x = 0; x < wide; x++) {
			const dither = ((BAYER[(y % 4) * 4 + (x % 4)] ?? 0) + 0.5) / 16;
			ctx.fillStyle = SKY[Math.floor(at + dither)] ?? '#ffe389';
			ctx.fillRect(x, y, 1, 1);
		}
	}
	for (let i = 0; i < 50; i++) {
		ctx.fillStyle = i % 4 === 0 ? '#ffffff' : '#c9a2e0';
		ctx.fillRect(Math.floor(grain(i) * wide), Math.floor(grain(i, 5) * horizon * 0.36), 1, 1);
	}
	const sunX = Math.round(wide * 0.5);
	const sunY = horizon - 22;
	const r = 46;
	for (let dy = -r; dy < horizon - sunY; dy++) {
		// The gaps widen towards the water.
		if (dy > -8 && (dy + 8) % 8 < 1 + (dy + 8) / 14) continue;
		const half = Math.floor(Math.sqrt(r * r - dy * dy));
		ctx.fillStyle = dy < -24 ? '#fff6c9' : dy < -2 ? '#ffeb9a' : '#ffd166';
		ctx.fillRect(sunX - half, sunY + dy, half * 2, 1);
	}
	for (let y = horizon; y < tall; y++) {
		const depth = (y - horizon) / (tall - horizon);
		ctx.fillStyle =
			depth < 0.12 ? '#d9566a' : depth < 0.34 ? '#94407c' : depth < 0.62 ? '#5d2f74' : '#3a2160';
		ctx.fillRect(0, y, wide, 1);
	}
	return canvas;
}

function paintHills(
	wide: number,
	look: { color: string; rim: string; size: number; seed: number; pines: boolean }
): HTMLCanvasElement {
	const tall = 70;
	const [canvas, ctx] = sheet(wide, tall);
	const { color, rim, size, seed, pines } = look;
	for (let x = 0; x < wide; x++) {
		const ridge =
			Math.sin((x + seed * 40) / 37) * 0.35 + Math.sin((x + seed * 90) / 17) * 0.16 + 0.5;
		// Low in the middle, so the sun stays in view.
		const valley = Math.min(1, Math.abs(x - wide / 2) / (wide * 0.32));
		const top = Math.round(tall - 5 - ridge * size * (0.2 + valley * 0.8));
		ctx.fillStyle = color;
		ctx.fillRect(x, top, 1, tall);
		ctx.fillStyle = rim;
		ctx.fillRect(x, top, 1, 1);
		if (pines && x % 5 === 0) {
			const pine = 5 + Math.floor(grain(x) * 7);
			ctx.fillStyle = color;
			for (let i = 0; i < pine; i++) {
				const half = Math.max(0, Math.floor(i / 2.6) - (i % 3 === 2 ? 1 : 0));
				ctx.fillRect(x - half, top - pine + i, half * 2 + 1, 1);
			}
		}
	}
	return canvas;
}

const ISLAND_WIDE = ISLAND_HALF * 2 + 40;
const ISLAND_TOP = 112;

function paintCabin(ctx: CanvasRenderingContext2D, x: number, floor: number): void {
	const wall = floor - 40;
	ctx.fillStyle = '#26162e';
	ctx.fillRect(x - 43, wall - 1, 86, 41);
	for (let y = wall; y < floor; y += 5) {
		ctx.fillStyle = '#70402f';
		ctx.fillRect(x - 42, y, 84, 5);
		ctx.fillStyle = '#8a5138';
		ctx.fillRect(x - 42, y, 84, 1);
		ctx.fillStyle = '#4e2a2b';
		ctx.fillRect(x - 42, y + 4, 84, 1);
	}
	ctx.fillStyle = '#26162e';
	ctx.fillRect(x + 21, wall - 34, 11, 20);
	ctx.fillStyle = '#7a4a4a';
	ctx.fillRect(x + 22, wall - 33, 9, 18);
	for (let i = 0; i < 27; i++) {
		const half = 12 + Math.floor(i * 1.5);
		ctx.fillStyle = '#26162e';
		ctx.fillRect(x - half - 1, wall - 27 + i, half * 2 + 2, 1);
		ctx.fillStyle = i % 4 === 3 ? '#3d2346' : i % 4 === 0 ? '#75456a' : '#5a3358';
		ctx.fillRect(x - half, wall - 27 + i, half * 2, 1);
	}
	for (const wx of [x - 34, x + 18]) {
		ctx.fillStyle = '#3b2030';
		ctx.fillRect(wx - 1, wall + 9, 18, 17);
		ctx.fillStyle = '#ffc857';
		ctx.fillRect(wx, wall + 10, 16, 15);
		ctx.fillStyle = '#ffe9a6';
		ctx.fillRect(wx, wall + 10, 7, 6);
		ctx.fillStyle = '#3b2030';
		ctx.fillRect(wx + 7, wall + 10, 1, 15);
		ctx.fillRect(wx, wall + 17, 16, 1);
	}
	ctx.fillStyle = '#3b2030';
	ctx.fillRect(x - 9, wall + 11, 18, 29);
	ctx.fillStyle = '#b5501f';
	ctx.fillRect(x - 8, wall + 12, 16, 28);
	ctx.fillStyle = '#8c3b18';
	ctx.fillRect(x - 5, wall + 15, 10, 9);
	ctx.fillRect(x - 5, wall + 27, 10, 10);
	ctx.fillStyle = '#ffd166';
	ctx.fillRect(x + 5, wall + 25, 2, 2);
}

function paintPine(ctx: CanvasRenderingContext2D, x: number, floor: number, tall: number): void {
	ctx.fillStyle = '#4e2a2b';
	ctx.fillRect(x - 2, floor - 10, 4, 10);
	for (let i = 0; i < tall; i++) {
		const tier = i % 12;
		const half = Math.floor(i * 0.17 + tier * 0.75) + 1;
		const y = floor - 8 - tall + i;
		ctx.fillStyle = '#1d2440';
		ctx.fillRect(x - half - 1, y, half * 2 + 2, 1);
		ctx.fillStyle = tier > 9 ? '#234a4d' : '#2f6658';
		ctx.fillRect(x - half, y, half * 2, 1);
		ctx.fillStyle = '#4f8f62';
		if (tier > 2) ctx.fillRect(x + Math.floor(half * 0.3), y, Math.ceil(half / 3), 1);
	}
}

const ROCK = ['#a2604a', '#83473f', '#633441', '#45253f'];

function rockAt(x: number, y: number, deep: number): string {
	if (y === deep - 1) return '#26162e';
	const shifted = x + ISLAND_HALF + (y % 14 > 6 ? 4 : 0);
	const tone = (y / deep) * 2.4 + grain(Math.floor(shifted / 9), Math.floor(y / 7)) * 1.2;
	const seam = y % 7 === 6 || shifted % 9 === 0;
	return ROCK[Math.min(3, Math.floor(tone) + (seam ? 1 : 0))] ?? '#45253f';
}

function paintIsland(): HTMLCanvasElement {
	const [canvas, ctx] = sheet(ISLAND_WIDE, ISLAND_TOP + 80);
	const mid = ISLAND_WIDE / 2;
	paintPine(ctx, mid - 88, ISLAND_TOP, 66);
	paintPine(ctx, mid - 66, ISLAND_TOP, 46);
	paintPine(ctx, mid + 84, ISLAND_TOP, 58);
	paintCabin(ctx, mid, ISLAND_TOP);
	// Knock the scenery back so the fighters stand out.
	ctx.globalCompositeOperation = 'source-atop';
	ctx.fillStyle = 'rgb(74 34 104 / 0.4)';
	ctx.fillRect(0, 0, ISLAND_WIDE, ISLAND_TOP);
	ctx.globalCompositeOperation = 'source-over';

	for (let x = -ISLAND_HALF; x < ISLAND_HALF; x++) {
		const across = Math.abs(x) / ISLAND_HALF;
		const chunk = Math.floor((x + ISLAND_HALF) / 7);
		const deep = Math.round(16 + 50 * (1 - across ** 1.7) + grain(chunk) * 9);
		for (let y = 0; y < deep; y++) {
			ctx.fillStyle = rockAt(x, y, deep);
			ctx.fillRect(mid + x, ISLAND_TOP + y, 1, 1);
		}
		const grass = 5 + Math.floor(grain(Math.floor(x / 2), 3) * 5);
		ctx.fillStyle = '#26162e';
		ctx.fillRect(mid + x, ISLAND_TOP + grass, 1, 1);
		ctx.fillStyle = '#2f8f55';
		ctx.fillRect(mid + x, ISLAND_TOP, 1, grass);
		ctx.fillStyle = '#62c95f';
		ctx.fillRect(mid + x, ISLAND_TOP, 1, 3);
		ctx.fillStyle = '#c6f27a';
		ctx.fillRect(mid + x, ISLAND_TOP, 1, 1);
	}
	ctx.fillStyle = '#26162e';
	ctx.fillRect(mid - ISLAND_HALF - 1, ISLAND_TOP, 1, 18);
	ctx.fillRect(mid + ISLAND_HALF, ISLAND_TOP, 1, 18);
	return canvas;
}

function paintPerch(half: number): HTMLCanvasElement {
	const wide = half * 2;
	const [canvas, ctx] = sheet(wide + 2, 12);
	ctx.fillStyle = '#26162e';
	ctx.fillRect(0, 0, wide + 2, 8);
	ctx.fillRect(6, 7, 6, 5);
	ctx.fillRect(wide - 10, 7, 6, 5);
	ctx.fillStyle = '#b06c3c';
	ctx.fillRect(1, 1, wide, 6);
	ctx.fillStyle = '#f4bd72';
	ctx.fillRect(1, 0, wide, 2);
	ctx.fillStyle = '#7a4430';
	ctx.fillRect(1, 5, wide, 2);
	ctx.fillRect(7, 7, 4, 4);
	ctx.fillRect(wide - 9, 7, 4, 4);
	for (let x = 12; x < wide; x += 13) ctx.fillRect(x, 1, 1, 5);
	return canvas;
}

export function createScene(wide: number, tall: number) {
	const horizon = Math.round(tall * 0.62);
	const sky = paintSky(wide, tall, horizon);
	const far = paintHills(wide + 40, {
		color: '#8f3a78',
		rim: '#e0656d',
		size: 52,
		seed: 1,
		pines: false
	});
	const near = paintHills(wide + 60, {
		color: '#47245f',
		rim: '#7d3674',
		size: 30,
		seed: 2,
		pines: true
	});
	const island = paintIsland();
	const perches = PERCHES.map((p) => paintPerch(p.half));

	return {
		back(ctx: CanvasRenderingContext2D, tick: number, cameraX: number): void {
			ctx.drawImage(sky, 0, 0);
			for (let i = 0; i < 5; i++) {
				const drift = (grain(i, 2) * wide + tick * (0.03 + i * 0.012)) % (wide + 90);
				const x = Math.floor(drift) - 80;
				const y = Math.floor(horizon * (0.16 + i * 0.12));
				ctx.fillStyle = i < 2 ? '#8e4a8c' : '#f7a27a';
				ctx.fillRect(x + 12, y - 3, 30, 3);
				ctx.fillRect(x, y, 64, 3);
				ctx.fillRect(x + 20, y + 3, 34, 2);
			}
			ctx.drawImage(far, Math.round(-20 - cameraX * 0.08), horizon - 68);
			for (let i = 0; i < 46; i++) {
				const depth = grain(i, 7);
				const y = horizon + 3 + Math.floor(depth * depth * (tall - horizon));
				const spread = 16 + depth * wide * 0.3;
				const long = 4 + Math.floor(depth * 22);
				const x = wide / 2 + (grain(i, 9) - 0.5) * 2 * spread + Math.sin(tick / 40 + i * 2) * 5;
				ctx.fillStyle = depth < 0.45 ? '#ffd27a' : '#f07f5a';
				ctx.fillRect(Math.round(x - long / 2), y, long, 1);
			}
			ctx.drawImage(near, Math.round(-30 - cameraX * 0.18), horizon - 64);
		},
		/** ctx is already moved so that 0, 0 is the middle of the island top. */
		stage(ctx: CanvasRenderingContext2D): void {
			ctx.drawImage(island, -ISLAND_WIDE / 2, -ISLAND_TOP);
			PERCHES.forEach((p, i) => {
				const art = perches[i];
				if (art) ctx.drawImage(art, p.x - p.half - 1, p.y);
			});
		}
	};
}

export type Scene = ReturnType<typeof createScene>;
