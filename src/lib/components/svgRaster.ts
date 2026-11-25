export async function rasterizeSvgMarkup(
	markup: string,
	width: number,
	height: number,
	ratio: number
): Promise<HTMLCanvasElement> {
	const sized = markup.replace('<svg', `<svg width="${width}" height="${height}"`);
	const url = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml' }));
	try {
		const image = new Image();
		image.src = url;
		await image.decode();
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(height * ratio);
		const context = canvas.getContext('2d');
		if (!context) throw new Error('Canvas is not available.');
		context.drawImage(image, 0, 0, canvas.width, canvas.height);
		return canvas;
	} finally {
		URL.revokeObjectURL(url);
	}
}
