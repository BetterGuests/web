const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 30_000;
const RECONNECT_JITTER = 0.3;

export function reconnectDelay(attempt: number, roll: number): number {
	const base = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** attempt);
	return Math.round(base * (1 - RECONNECT_JITTER + roll * RECONNECT_JITTER));
}
