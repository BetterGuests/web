const SETTLE_SECONDS = 8;
const STEP_SHOWN_EARLY = 0.9;

export function steadyShare(shown: number, done: number, total: number, seconds: number): number {
	if (total <= 0) return shown;
	if (done >= total) return 1;
	const reached = Math.max(shown, done / total);
	const ceiling = (done + STEP_SHOWN_EARLY) / total;
	const gap = Math.max(0, ceiling - reached);
	return reached + gap * (1 - Math.exp(-seconds / SETTLE_SECONDS));
}
