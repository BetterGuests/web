export const TYPING_VISIBLE_MS = 6000;
export const TYPING_PING_MS = 3000;

export type TypingSignal = 'typing' | 'idle';

export class TypingPinger {
	#lastPingAt = Number.NEGATIVE_INFINITY;
	#showing = false;

	next(draft: string, now: number): TypingSignal | null {
		if (draft.trim() === '') return this.stop();
		if (now - this.#lastPingAt < TYPING_PING_MS) return null;
		this.#lastPingAt = now;
		this.#showing = true;
		return 'typing';
	}

	stop(): TypingSignal | null {
		const wasShowing = this.#showing;
		this.reset();
		return wasShowing ? 'idle' : null;
	}

	reset(): void {
		this.#lastPingAt = Number.NEGATIVE_INFINITY;
		this.#showing = false;
	}
}

export class TypingWatch {
	#until = 0;

	heard(now: number): void {
		this.#until = now + TYPING_VISIBLE_MS;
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
