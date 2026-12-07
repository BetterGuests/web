export function playOtter(
	canvas: HTMLCanvasElement,
	motion: 'jump' | 'point' | 'surf' | 'uncleSam' | 'wave',
	options?: { playing?: boolean }
): () => void;
