import { MAX_SCREENSHOT_BYTES } from '#lib/feedback/feedback.ts';

const LONGEST_SIDE = 2000;
const QUALITIES = [0.85, 0.7, 0.55, 0.4];

export async function shrinkScreenshot(file: Blob): Promise<Blob | null> {
	const image = await createImageBitmap(file);
	const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(image.width * scale);
	canvas.height = Math.round(image.height * scale);
	const context = canvas.getContext('2d');
	context?.drawImage(image, 0, 0, canvas.width, canvas.height);
	image.close();
	if (!context) return null;
	for (const quality of QUALITIES) {
		const blob = await new Promise<Blob | null>((done) => {
			canvas.toBlob(done, 'image/jpeg', quality);
		});
		if (blob && blob.size <= MAX_SCREENSHOT_BYTES) return blob;
	}
	return null;
}

export function base64Of(blob: Blob): Promise<string> {
	return new Promise((done, fail) => {
		const reader = new FileReader();
		reader.onload = () => {
			const url = typeof reader.result === 'string' ? reader.result : '';
			done(url.slice(url.indexOf(',') + 1));
		};
		reader.onerror = () => {
			fail(new Error('That picture could not be read.'));
		};
		reader.readAsDataURL(blob);
	});
}
