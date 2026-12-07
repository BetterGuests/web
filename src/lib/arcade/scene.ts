import type { Stage, StageId } from './stages.ts';
import { THEMES, type Theme } from './themes.ts';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function sheet(wide: number, tall: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
	const canvas = document.createElement('canvas');
	canvas.width = wide;
	canvas.height = tall;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('This browser cannot draw the game');
	return [canvas, ctx];
}

function grain(x: number, y = 0): number {
	const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
	return value - Math.floor(value);
}

function paintSky(wide: number, tall: number, horizon: number, theme: Theme): HTMLCanvasElement {
	const [canvas, ctx] = sheet(wide, tall);
	for (let y = 0; y < horizon; y++) {
		const at = (y / horizon) * (theme.sky.length - 1);
		for (let x = 0; x < wide; x++) {
			const dither = ((BAYER[(y % 4) * 4 + (x % 4)] ?? 0) + 0.5) / 16;
			ctx.fillStyle = theme.sky[Math.floor(at + dither)] ?? theme.sun[2];
			ctx.fillRect(x, y, 1, 1);
		}
	}
	for (let i = 0; i < 50; i++) {
		ctx.fillStyle = i % 4 === 0 ? '#ffffff' : theme.star;
		ctx.fillRect(Math.floor(grain(i) * wide), Math.floor(grain(i, 5) * horizon * 0.36), 1, 1);
	}
	const sunX = Math.round(wide * 0.5);
	const sunY = horizon - 22;
	const r = 46;
	for (let dy = -r; dy < horizon - sunY; dy++) {
		if (dy > -8 && (dy + 8) % 8 < 1 + (dy + 8) / 14) continue;
		const half = Math.floor(Math.sqrt(r * r - dy * dy));
		ctx.fillStyle = theme.sun[dy < -24 ? 0 : dy < -2 ? 1 : 2];
		ctx.fillRect(sunX - half, sunY + dy, half * 2, 1);
	}
	for (let y = horizon; y < tall; y++) {
		const depth = (y - horizon) / (tall - horizon);
		ctx.fillStyle = theme.water[depth < 0.12 ? 0 : depth < 0.34 ? 1 : depth < 0.62 ? 2 : 3];
		ctx.fillRect(0, y, wide, 1);
	}
	return canvas;
}

type Range = Theme['far'];

function ridgeHeight(shape: Range['shape'], x: number, seed: number): number {
	const wave = Math.sin((x + seed * 40) / 37) * 0.35 + Math.sin((x + seed * 90) / 17) * 0.16 + 0.5;
	if (shape === 'mesas') return wave > 0.55 ? 0.9 : wave > 0.4 ? 0.5 : 0.15;
	if (shape === 'peaks') return Math.abs(((x + seed * 31) % 74) - 37) / -37 + 1.1;
	if (shape === 'towers') return 0.25 + grain(Math.floor(x / 11), seed) * 0.95;
	if (shape === 'flat') return 0.12 + wave * 0.1;
	return wave;
}

function paintHills(wide: number, range: Range): HTMLCanvasElement {
	const tall = 70;
	const [canvas, ctx] = sheet(wide, tall);
	const { color, rim, size, seed, shape, trees, snow, lights } = range;
	for (let x = 0; x < wide; x++) {
		const valley = Math.min(1, Math.abs(x - wide / 2) / (wide * 0.32));
		const top = Math.round(tall - 5 - ridgeHeight(shape, x, seed) * size * (0.2 + valley * 0.8));
		ctx.fillStyle = color;
		ctx.fillRect(x, top, 1, tall);
		ctx.fillStyle = rim;
		ctx.fillRect(x, top, 1, 1);
		if (snow) ctx.fillRect(x, top, 1, Math.max(0, Math.floor((tall - 28 - top) * 0.45)));
		if (lights && x % 11 > 1 && x % 3 === 0) {
			ctx.fillStyle = lights;
			for (let y = top + 3; y < tall - 4; y += 4) {
				if (grain(x, y) > 0.72) ctx.fillRect(x, y, 1, 2);
			}
		}
		if (trees && x % 5 === 0) {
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

function block(
	ctx: CanvasRenderingContext2D,
	color: string,
	x: number,
	y: number,
	wide: number,
	tall: number
): void {
	ctx.fillStyle = color;
	ctx.fillRect(x, y, wide, tall);
}

function paintCactus(ctx: CanvasRenderingContext2D, x: number, floor: number, tall: number): void {
	const arm = floor - Math.floor(tall * 0.55);
	block(ctx, '#1d3a2c', x - 4, floor - tall, 8, tall);
	block(ctx, '#3f8a55', x - 3, floor - tall + 1, 6, tall - 1);
	block(ctx, '#3f8a55', x - 11, arm, 9, 5);
	block(ctx, '#3f8a55', x - 11, arm - 12, 5, 13);
	block(ctx, '#3f8a55', x + 2, arm - 8, 10, 5);
	block(ctx, '#3f8a55', x + 7, arm - 18, 5, 11);
	block(ctx, '#7fc06a', x - 1, floor - tall + 2, 1, tall - 4);
}

function paintPalm(ctx: CanvasRenderingContext2D, x: number, floor: number, tall: number): void {
	for (let i = 0; i < tall; i++) {
		const lean = Math.floor((i / tall) ** 2 * 9);
		block(ctx, i % 5 === 0 ? '#5a3328' : '#9a6040', x + lean, floor - i, 5, 1);
	}
	const top = floor - tall;
	for (let i = 0; i < 24; i++) {
		const droop = Math.floor((i * i) / 40);
		block(ctx, '#1f7a52', x + 11 + i, top + droop - 3, 1, 5);
		block(ctx, '#2f9a60', x + 11 - i, top + droop - 3, 1, 5);
		block(ctx, '#5cc474', x + 11 + Math.floor(i * 0.6), top - 6 - i / 3 + droop, 2, 3);
		block(ctx, '#5cc474', x + 11 - Math.floor(i * 0.6), top - 6 - i / 3 + droop, 2, 3);
	}
	block(ctx, '#7a4a2a', x + 8, top, 7, 5);
}

function paintWaterTower(ctx: CanvasRenderingContext2D, x: number, floor: number): void {
	for (const leg of [-14, 0, 12]) block(ctx, '#2b2038', x + leg, floor - 24, 3, 24);
	block(ctx, '#2b2038', x - 19, floor - 56, 38, 33);
	for (let i = 0; i < 12; i++) block(ctx, '#6d3b3a', x - 18 + i * 3, floor - 55, 2, 31);
	block(ctx, '#2b2038', x - 18, floor - 46, 36, 2);
	block(ctx, '#2b2038', x - 18, floor - 32, 36, 2);
	for (let i = 0; i < 12; i++)
		block(ctx, '#4a3a5c', x - 20 + i * 1.7, floor - 56 - i, 40 - i * 3.4, 1);
}

function paintBillboard(ctx: CanvasRenderingContext2D, x: number, floor: number): void {
	block(ctx, '#2b2038', x - 20, floor - 20, 4, 20);
	block(ctx, '#2b2038', x + 16, floor - 20, 4, 20);
	block(ctx, '#2b2038', x - 30, floor - 50, 60, 30);
	block(ctx, '#f55d0a', x - 28, floor - 48, 56, 26);
	block(ctx, '#fff2a8', x - 20, floor - 42, 40, 4);
	block(ctx, '#ffffff', x - 14, floor - 33, 28, 3);
}

function paintHut(ctx: CanvasRenderingContext2D, x: number, floor: number): void {
	for (const leg of [-18, 15]) block(ctx, '#5a3350', x + leg, floor - 18, 3, 18);
	block(ctx, '#3b2030', x - 24, floor - 44, 48, 28);
	block(ctx, '#ff7a8a', x - 22, floor - 42, 44, 24);
	block(ctx, '#7ff6ff', x - 14, floor - 37, 28, 12);
	block(ctx, '#3b2030', x - 28, floor - 50, 56, 6);
	block(ctx, '#ffe066', x - 26, floor - 49, 52, 3);
}

function paintGeyser(ctx: CanvasRenderingContext2D, x: number, floor: number): void {
	for (let i = 0; i < 52; i++) {
		const half = 2 + Math.floor((i / 52) ** 3 * 3 + (1 - i / 52) * grain(i) * 9);
		block(ctx, i % 3 === 0 ? '#ffffff' : '#cdeef5', x - half, floor - 56 + i, half * 2, 1);
	}
	for (let i = 0; i < 5; i++) block(ctx, '#d9b48c', x - 8 - i * 3, floor - 5 + i, 16 + i * 6, 1);
}

function paintWindmill(ctx: CanvasRenderingContext2D, x: number, floor: number): void {
	for (let i = 0; i < 46; i++) {
		const spread = Math.floor(i / 4);
		block(ctx, '#4e2a2b', x - spread, floor - 46 + i, 2, 1);
		block(ctx, '#4e2a2b', x + spread, floor - 46 + i, 2, 1);
		if (i % 12 === 6) block(ctx, '#4e2a2b', x - spread, floor - 46 + i, spread * 2, 1);
	}
	for (let i = 3; i < 15; i++) {
		for (const [dx, dy] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
			[1, 1],
			[-1, -1],
			[1, -1],
			[-1, 1]
		] as const) {
			const reach = dx !== 0 && dy !== 0 ? i * 0.7 : i;
			block(ctx, '#e8dcc8', x + Math.round(dx * reach), floor - 48 + Math.round(dy * reach), 2, 2);
		}
	}
}

const SCENERY: Readonly<
	Record<StageId, (ctx: CanvasRenderingContext2D, mid: number, floor: number) => void>
> = {
	tahoe: (ctx, mid, floor) => {
		paintPine(ctx, mid - 88, floor, 66);
		paintPine(ctx, mid - 66, floor, 46);
		paintPine(ctx, mid + 84, floor, 58);
		paintCabin(ctx, mid, floor);
	},
	canyon: (ctx, mid, floor) => {
		paintCactus(ctx, mid - 68, floor, 40);
		paintCactus(ctx, mid + 30, floor, 26);
		paintCactus(ctx, mid + 76, floor, 48);
	},
	newyork: (ctx, mid, floor) => {
		paintWaterTower(ctx, mid - 60, floor);
		paintBillboard(ctx, mid + 6, floor);
		paintWaterTower(ctx, mid + 100, floor);
	},
	florida: (ctx, mid, floor) => {
		paintPalm(ctx, mid - 110, floor, 56);
		paintHut(ctx, mid - 40, floor);
		paintPalm(ctx, mid + 60, floor, 44);
		paintPalm(ctx, mid + 96, floor, 66);
	},
	alaska: (ctx, mid, floor) => {
		paintPine(ctx, mid - 72, floor, 54);
		paintPine(ctx, mid - 48, floor, 34);
		paintPine(ctx, mid + 52, floor, 42);
		paintPine(ctx, mid + 74, floor, 64);
	},
	yellowstone: (ctx, mid, floor) => {
		paintPine(ctx, mid - 96, floor, 58);
		paintGeyser(ctx, mid, floor);
		paintPine(ctx, mid + 92, floor, 50);
	},
	texas: (ctx, mid, floor) => {
		paintCactus(ctx, mid - 94, floor, 34);
		paintWindmill(ctx, mid + 62, floor);
		paintCactus(ctx, mid + 106, floor, 22);
	}
};

function rockAt(x: number, y: number, deep: number, theme: Theme): string {
	if (y === deep - 1) return '#26162e';
	const shifted = x + 200 + (y % 14 > 6 ? 4 : 0);
	const tone = (y / deep) * 2.4 + grain(Math.floor(shifted / 9), Math.floor(y / 7)) * 1.2;
	const seam = y % 7 === 6 || shifted % 9 === 0;
	return theme.rock[Math.min(3, Math.floor(tone) + (seam ? 1 : 0))] ?? theme.rock[3];
}

function paintIsland(stage: Stage, theme: Theme): HTMLCanvasElement {
	const { half } = stage;
	const [canvas, ctx] = sheet(half * 2 + 40, ISLAND_TOP + 80);
	const mid = half + 20;
	SCENERY[stage.id](ctx, mid, ISLAND_TOP);
	ctx.globalCompositeOperation = 'source-atop';
	ctx.fillStyle = theme.haze;
	ctx.fillRect(0, 0, canvas.width, ISLAND_TOP);
	ctx.globalCompositeOperation = 'source-over';

	const [deepTop, midTop, lip] = theme.ground;
	for (let x = -half; x < half; x++) {
		const across = Math.abs(x) / half;
		const chunk = Math.floor((x + half) / 7);
		const deep = Math.round(16 + 50 * (1 - across ** 1.7) + grain(chunk) * 9);
		for (let y = 0; y < deep; y++) {
			block(ctx, rockAt(x, y, deep, theme), mid + x, ISLAND_TOP + y, 1, 1);
		}
		const grass = 5 + Math.floor(grain(Math.floor(x / 2), 3) * 5);
		block(ctx, '#26162e', mid + x, ISLAND_TOP + grass, 1, 1);
		block(ctx, deepTop, mid + x, ISLAND_TOP, 1, grass);
		block(ctx, midTop, mid + x, ISLAND_TOP, 1, 3);
		block(ctx, lip, mid + x, ISLAND_TOP, 1, 1);
	}
	block(ctx, '#26162e', mid - half - 1, ISLAND_TOP, 1, 18);
	block(ctx, '#26162e', mid + half, ISLAND_TOP, 1, 18);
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

export function createScene(wide: number, tall: number, stage: Stage) {
	const theme = THEMES[stage.id];
	const horizon = Math.round(tall * 0.62);
	const sky = paintSky(wide, tall, horizon, theme);
	const far = paintHills(wide + 40, theme.far);
	const near = paintHills(wide + 60, theme.near);
	const island = paintIsland(stage, theme);
	const perches = stage.perches.map((p) => paintPerch(p.half));

	return {
		back(ctx: CanvasRenderingContext2D, tick: number, cameraX: number): void {
			ctx.drawImage(sky, 0, 0);
			for (let i = 0; i < 5; i++) {
				const drift = (grain(i, 2) * wide + tick * (0.03 + i * 0.012)) % (wide + 90);
				const x = Math.floor(drift) - 80;
				const y = Math.floor(horizon * (0.16 + i * 0.12));
				ctx.fillStyle = theme.cloud[i < 2 ? 0 : 1];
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
				ctx.fillStyle = theme.glint[depth < 0.45 ? 0 : 1];
				ctx.fillRect(Math.round(x - long / 2), y, long, 1);
			}
			ctx.drawImage(near, Math.round(-30 - cameraX * 0.18), horizon - 64);
		},
		stage(ctx: CanvasRenderingContext2D): void {
			ctx.drawImage(island, -island.width / 2, -ISLAND_TOP);
			stage.perches.forEach((p, i) => {
				const art = perches[i];
				if (art) ctx.drawImage(art, p.x - p.half - 1, p.y);
			});
		}
	};
}

export type Scene = ReturnType<typeof createScene>;
