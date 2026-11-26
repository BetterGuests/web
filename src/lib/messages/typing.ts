export const TYPING_PING_MS = 4000;
export const TYPING_VISIBLE_MS = 6000;
export const LIVE_DRAFT_VISIBLE_MS = 20_000;
export const DRAFT_INTERVAL_MS = 150;

export interface DraftStep {
	readonly send: boolean;
	readonly retryIn: number;
}

export class DraftStreamer {
	#lastSent = '';
	#lastSentAt = Number.NEGATIVE_INFINITY;

	next(draft: string, now: number): DraftStep {
		if (draft === this.#lastSent) return { send: false, retryIn: 0 };
		const wait = DRAFT_INTERVAL_MS - (now - this.#lastSentAt);
		if (wait > 0 && draft !== '') return { send: false, retryIn: wait };
		this.#lastSent = draft;
		this.#lastSentAt = now;
		return { send: true, retryIn: 0 };
	}

	get showing(): boolean {
		return this.#lastSent !== '';
	}

	reset(): void {
		this.#lastSent = '';
		this.#lastSentAt = Number.NEGATIVE_INFINITY;
	}
}

export class TypingPinger {
	#lastPing = Number.NEGATIVE_INFINITY;

	shouldPing(draft: string, now: number): boolean {
		if (draft.trim().length === 0) return false;
		if (now - this.#lastPing < TYPING_PING_MS) return false;
		this.#lastPing = now;
		return true;
	}

	reset(): void {
		this.#lastPing = Number.NEGATIVE_INFINITY;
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
