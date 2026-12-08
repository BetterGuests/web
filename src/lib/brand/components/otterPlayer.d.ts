export type OtterMotionName =
	'hatTip' | 'joy' | 'jump' | 'laugh' | 'point' | 'shrug' | 'surf' | 'uncleSam' | 'wave' | 'worry';

export function playOtter(
	canvas: HTMLCanvasElement,
	motion: OtterMotionName,
	options?: { playing?: boolean }
): () => void;
