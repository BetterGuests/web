import fontUrl from '@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2?url';

const FAMILY = 'Arcade Press Start';
const CELL = 8;

export async function loadFont(): Promise<void> {
	try {
		document.fonts.add(await new FontFace(FAMILY, `url(${fontUrl})`).load());
	} catch {
		// Falls back to the device's monospace font.
	}
}

export interface TextStyle {
	color: string;
	/** Second colour for the lower half, like an arcade logo. */
	lower?: string;
	scale?: number;
	align?: 'left' | 'center' | 'right';
}

const made = new Map<string, HTMLCanvasElement>();
const MAX_MADE = 300;

/** Draws the letters once at 8 pixels, hard-edged, then scales them by whole numbers. */
function lettering(text: string, style: TextStyle): HTMLCanvasElement {
	const key = `${text}|${style.color}|${style.lower ?? ''}`;
	const known = made.get(key);
	if (known) return known;
	const canvas = document.createElement('canvas');
	canvas.width = text.length * CELL + 2;
	canvas.height = CELL + 3;
	const ctx = canvas.getContext('2d', { willReadFrequently: true });
	if (!ctx) return canvas;
	ctx.font = `${CELL}px "${FAMILY}", monospace`;
	ctx.textBaseline = 'alphabetic';
	Array.from(text).forEach((letter, i) => {
		ctx.fillText(letter, 1 + i * CELL, 1 + CELL);
	});
	const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
	const solid = (x: number, y: number) =>
		x >= 0 && y >= 0 && x < canvas.width && (data[(y * canvas.width + x) * 4 + 3] ?? 0) > 110;
	ctx.clearRect(0, 0, canvas.width, canvas.height);
	for (let y = 0; y < canvas.height; y++) {
		for (let x = 0; x < canvas.width; x++) {
			const edge =
				solid(x - 1, y) ||
				solid(x + 1, y) ||
				solid(x, y - 1) ||
				solid(x, y + 1) ||
				solid(x, y - 2) ||
				solid(x - 1, y - 1) ||
				solid(x + 1, y - 1);
			if (solid(x, y)) ctx.fillStyle = y > 5 ? (style.lower ?? style.color) : style.color;
			else if (edge) ctx.fillStyle = '#1c1226';
			else continue;
			ctx.fillRect(x, y, 1, 1);
		}
	}
	if (made.size > MAX_MADE) made.clear();
	made.set(key, canvas);
	return canvas;
}

export function write(
	ctx: CanvasRenderingContext2D,
	text: string,
	x: number,
	y: number,
	style: TextStyle
): void {
	const art = lettering(text, style);
	const scale = style.scale ?? 1;
	const wide = art.width * scale;
	const left = style.align === 'center' ? x - wide / 2 : style.align === 'right' ? x - wide : x;
	ctx.drawImage(art, Math.round(left), Math.round(y), wide, art.height * scale);
}
