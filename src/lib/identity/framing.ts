import type { Side } from '#lib/identity/types.ts';

export interface Size {
	readonly width: number;
	readonly height: number;
}

export interface Rect extends Size {
	readonly x: number;
	readonly y: number;
}

const CARD_ASPECT = 85.6 / 54;
const PASSPORT_ASPECT = 125 / 88;
const SELFIE_ASPECT = 3 / 4;
const GUIDE_MAX_WIDTH = 0.92;
const GUIDE_MAX_HEIGHT = 0.86;
const CROP_MARGIN = 0.08;
export const MIN_PHOTO_SHORT_SIDE = 600;

export function aspectFor(side: Side): number {
	if (side === 'selfie') return SELFIE_ASPECT;
	return side === 'passport' ? PASSPORT_ASPECT : CARD_ASPECT;
}

export function largeEnough(photo: Size): boolean {
	return Math.min(photo.width, photo.height) >= MIN_PHOTO_SHORT_SIDE;
}

export function guideRect(stage: Size, aspect: number): Rect {
	const width = Math.min(stage.width * GUIDE_MAX_WIDTH, stage.height * GUIDE_MAX_HEIGHT * aspect);
	const height = width / aspect;
	return { x: (stage.width - width) / 2, y: (stage.height - height) / 2, width, height };
}

export function sourceRect(video: Size, stage: Size, guide: Rect, margin: number): Rect | null {
	const scale = Math.max(stage.width / video.width, stage.height / video.height);
	if (!Number.isFinite(scale) || scale <= 0) return null;
	const hiddenX = (video.width * scale - stage.width) / 2;
	const hiddenY = (video.height * scale - stage.height) / 2;
	const centerX = (guide.x + guide.width / 2 + hiddenX) / scale;
	const centerY = (guide.y + guide.height / 2 + hiddenY) / scale;
	const grow = 1 + margin * 2;
	const width = (guide.width * grow) / scale;
	const height = (guide.height * grow) / scale;
	return { x: centerX - width / 2, y: centerY - height / 2, width, height };
}

export function cropRect(video: Size, stage: Size, guide: Rect): Rect {
	const wanted = sourceRect(video, stage, guide, CROP_MARGIN);
	if (!wanted) return { x: 0, y: 0, ...video };
	const width = fit(wanted.width, video.width);
	const height = fit(wanted.height, video.height);
	return {
		x: within(wanted.x + (wanted.width - width) / 2, video.width - width),
		y: within(wanted.y + (wanted.height - height) / 2, video.height - height),
		width,
		height
	};
}

function fit(wanted: number, available: number): number {
	return Math.round(Math.min(available, Math.max(wanted, MIN_PHOTO_SHORT_SIDE)));
}

function within(start: number, limit: number): number {
	return Math.round(Math.min(Math.max(start, 0), limit));
}
