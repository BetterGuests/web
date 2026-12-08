export const SEND_OFF_MS = 2200;

const STRIDE_MS = 300;

export function sendOffAt(elapsed: number, viewportWidth: number, size: number) {
	const progress = Math.min(1, Math.max(0, elapsed) / SEND_OFF_MS);
	return {
		x: -size + (viewportWidth + size) * progress,
		cycle: (Math.max(0, elapsed) % STRIDE_MS) / STRIDE_MS,
		done: progress === 1
	};
}
