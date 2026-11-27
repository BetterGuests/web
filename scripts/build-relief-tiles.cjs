const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const [source, outDir, maxZoomArg] = process.argv.slice(2);
const TILE = 512;
const MAX_ZOOM = Number(maxZoomArg ?? 5);
const CHANNELS = 3;
const WEBP_QUALITY = 78;

async function equirectAtWidth(width) {
	const { data, info } = await sharp(source, { limitInputPixels: false })
		.resize(width, width / 2, { kernel: 'lanczos3', fit: 'fill' })
		.raw()
		.toBuffer({ resolveWithObject: true });
	return { data, width: info.width, height: info.height };
}

function sampler(img) {
	return (column, row, out, at) => {
		const c = Math.min(Math.max(column, 0), img.width - 1.001);
		const r = Math.min(Math.max(row, 0), img.height - 1.001);
		const c0 = Math.floor(c);
		const r0 = Math.floor(r);
		const fc = c - c0;
		const fr = r - r0;
		const c1 = (c0 + 1) % img.width;
		const r1 = r0 + 1;
		for (let k = 0; k < CHANNELS; k++) {
			const p00 = img.data[(r0 * img.width + c0) * CHANNELS + k];
			const p01 = img.data[(r0 * img.width + c1) * CHANNELS + k];
			const p10 = img.data[(r1 * img.width + c0) * CHANNELS + k];
			const p11 = img.data[(r1 * img.width + c1) * CHANNELS + k];
			const top = p00 + (p01 - p00) * fc;
			const bottom = p10 + (p11 - p10) * fc;
			out[at + k] = Math.round(top + (bottom - top) * fr);
		}
	};
}

async function main() {
	let written = 0;
	let bytes = 0;
	for (let z = 0; z <= MAX_ZOOM; z++) {
		const worldSize = TILE * 2 ** z;
		const img = await equirectAtWidth(Math.min(worldSize, 21600));
		const sample = sampler(img);
		const tiles = 2 ** z;
		const rowOf = new Float64Array(TILE);
		for (let y = 0; y < tiles; y++) {
			for (let py = 0; py < TILE; py++) {
				const globalY = y * TILE + py + 0.5;
				const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * globalY) / worldSize)));
				rowOf[py] = ((Math.PI / 2 - lat) / Math.PI) * img.height - 0.5;
			}
			for (let x = 0; x < tiles; x++) {
				const pixels = Buffer.alloc(TILE * TILE * CHANNELS);
				for (let py = 0; py < TILE; py++) {
					for (let px = 0; px < TILE; px++) {
						const column = ((x * TILE + px + 0.5) / worldSize) * img.width - 0.5;
						sample(column, rowOf[py], pixels, (py * TILE + px) * CHANNELS);
					}
				}
				const file = path.join(outDir, String(z), String(x), `${y}.webp`);
				fs.mkdirSync(path.dirname(file), { recursive: true });
				const webp = await sharp(pixels, { raw: { width: TILE, height: TILE, channels: CHANNELS } })
					.webp({ quality: WEBP_QUALITY })
					.toBuffer();
				fs.writeFileSync(file, webp);
				written++;
				bytes += webp.length;
			}
		}
		console.log(`z${z}: ${tiles * tiles} tiles, total ${(bytes / 1e6).toFixed(1)} MB`);
	}
	console.log(`${written} tiles`);
}

main();
