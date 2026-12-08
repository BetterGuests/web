import type { OtterMotionName } from '#lib/brand/components/otterPlayer.js';

export interface Sticker {
	readonly name: string;
	readonly motion: OtterMotionName;
	readonly label: string;
	readonly left: number;
	readonly top: number;
	readonly side: number;
}

export const ART_SIZE = 1000;

export const STICKERS: readonly Sticker[] = [
	{ name: 'wave', motion: 'wave', label: 'Otter waving', left: 102, top: 164, side: 780 },
	{ name: 'joy', motion: 'joy', label: 'Happy otter', left: 64, top: 164, side: 780 },
	{ name: 'laugh', motion: 'laugh', label: 'Otter laughing', left: -14, top: 164, side: 780 },
	{ name: 'jump', motion: 'jump', label: 'Otter jumping', left: -1, top: 114, side: 830 },
	{
		name: 'hat_tip',
		motion: 'hatTip',
		label: 'Otter tipping a hat',
		left: 76,
		top: 164,
		side: 780
	},
	{ name: 'point', motion: 'point', label: 'Otter pointing', left: -6, top: 164, side: 780 },
	{ name: 'shrug', motion: 'shrug', label: 'Otter shrugging', left: 88, top: 164, side: 780 },
	{ name: 'worry', motion: 'worry', label: 'Worried otter', left: 82, top: 164, side: 780 }
];

export function stickerNamed(name: string | undefined): Sticker | undefined {
	return STICKERS.find((sticker) => sticker.name === name);
}

export function previewText(message: {
	readonly body: string;
	readonly imageUrl?: string;
	readonly sticker?: string;
}): string {
	if (message.body) return message.body;
	if (message.imageUrl !== undefined) return 'Photo';
	return message.sticker ? 'Sticker' : '';
}
