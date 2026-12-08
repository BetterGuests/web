export interface AttemptLimiter {
	allow(key: string): boolean;
}

const MAX_TRACKED_KEYS = 10_000;

export function createAttemptLimiter(
	limit: number,
	windowMs: number,
	now: () => number = Date.now
): AttemptLimiter {
	const attempts = new Map<string, number[]>();

	function recent(key: string, at: number): number[] {
		return (attempts.get(key) ?? []).filter((time) => at - time < windowMs);
	}

	function forgetOldest(): void {
		const oldest = attempts.keys().next();
		if (!oldest.done) attempts.delete(oldest.value);
	}

	return {
		allow(key) {
			const at = now();
			const kept = recent(key, at);
			if (kept.length >= limit) {
				attempts.set(key, kept);
				return false;
			}
			attempts.delete(key);
			if (attempts.size >= MAX_TRACKED_KEYS) forgetOldest();
			attempts.set(key, [...kept, at]);
			return true;
		}
	};
}
