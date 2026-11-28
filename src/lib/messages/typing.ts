export const TYPING_VISIBLE_MS = 6000;
export const LIVE_DRAFT_VISIBLE_MS = 75_000;
export const DRAFT_INTERVAL_MS = 150;
export const DRAFT_REFRESH_MS = 8000;

export interface DraftStep {
	readonly send: boolean;
	readonly retryIn: number;
}

export class DraftStreamer {
	#lastSent = '';
	#lastSentAt = Number.NEGATIVE_INFINITY;

	next(draft: string, now: number): DraftStep {
		const unchanged = draft === this.#lastSent;
		if (unchanged && draft === '') return { send: false, retryIn: 0 };
		const gap = unchanged ? DRAFT_REFRESH_MS : DRAFT_INTERVAL_MS;
		const wait = gap - (now - this.#lastSentAt);
		if (wait > 0 && draft !== '') return { send: false, retryIn: wait };
		this.#lastSent = draft;
		this.#lastSentAt = now;
		return { send: true, retryIn: draft === '' ? 0 : DRAFT_REFRESH_MS };
	}

	get showing(): boolean {
		return this.#lastSent !== '';
	}

	reset(): void {
		this.#lastSent = '';
		this.#lastSentAt = Number.NEGATIVE_INFINITY;
	}
}

export class TypingWatch {
	#until = 0;

	heard(now: number, visibleMs: number = TYPING_VISIBLE_MS): void {
		this.#until = now + visibleMs;
	}

	stopped(): void {
		this.#until = 0;
	}

	isTyping(now: number): boolean {
		return now < this.#until;
	}

	remaining(now: number): number {
		return Math.max(0, this.#until - now);
	}
}
