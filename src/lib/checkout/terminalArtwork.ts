const EMPTY_TERMINAL_SRC = '/payment/terminal-empty.webp';
const SCREEN_SPRITE_SRC = '/payment/terminal-screens.webp';

export interface TerminalArtwork {
	terminal: HTMLImageElement;
	screens: HTMLImageElement;
}

let artwork: Promise<TerminalArtwork> | undefined;

async function loadImage(src: string): Promise<HTMLImageElement> {
	const image = new Image();
	image.src = src;
	await image.decode();
	return image;
}

export function preloadPaymentTerminal(): Promise<TerminalArtwork> {
	artwork ??= Promise.all([loadImage(EMPTY_TERMINAL_SRC), loadImage(SCREEN_SPRITE_SRC)]).then(
		([terminal, screens]) => ({ terminal, screens })
	);
	artwork.catch(() => {
		artwork = undefined;
	});
	return artwork;
}

export type Rgb = readonly [number, number, number];

export const SLOT_REGION = { x: 90, y: 335, width: 120, height: 65 };

const EMPTY_SLOT: Rgb = [26, 20, 16];
const STUB_LIGHTNESS = 0.3 * 241 + 0.59 * 128 + 0.11 * 55;
const STUB_REDNESS_START = 60;
const STUB_REDNESS_FULL = 100;

export function parseHexColor(value: string): Rgb | null {
	const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value.trim());
	if (!match) return null;
	return [
		Number.parseInt(match[1] ?? '0', 16),
		Number.parseInt(match[2] ?? '0', 16),
		Number.parseInt(match[3] ?? '0', 16)
	];
}

export function repaintSlotStub(pixels: Uint8ClampedArray, tint: Rgb | null): void {
	for (let index = 0; index < pixels.length; index += 4) {
		const red = pixels[index] ?? 0;
		const green = pixels[index + 1] ?? 0;
		const blue = pixels[index + 2] ?? 0;
		const stubShare = Math.min(
			1,
			Math.max(0, (red - green - STUB_REDNESS_START) / (STUB_REDNESS_FULL - STUB_REDNESS_START))
		);
		if (stubShare === 0) continue;
		const shade = (0.3 * red + 0.59 * green + 0.11 * blue) / STUB_LIGHTNESS;
		const [targetRed, targetGreen, targetBlue] = tint
			? tint.map((channel) => Math.min(255, channel * shade))
			: EMPTY_SLOT;
		pixels[index] = red + (targetRed - red) * stubShare;
		pixels[index + 1] = green + (targetGreen - green) * stubShare;
		pixels[index + 2] = blue + (targetBlue - blue) * stubShare;
	}
}

export function terminalWithSlot(terminal: HTMLImageElement, tint: Rgb | null): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.width = terminal.naturalWidth;
	canvas.height = terminal.naturalHeight;
	const context = canvas.getContext('2d');
	if (!context) return canvas;
	context.drawImage(terminal, 0, 0);
	const { x, y, width, height } = SLOT_REGION;
	const region = context.getImageData(x, y, width, height);
	repaintSlotStub(region.data, tint);
	context.putImageData(region, x, y);
	return canvas;
}
