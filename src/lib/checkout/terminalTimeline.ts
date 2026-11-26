export type TerminalOutcome = 'processing' | 'approved' | 'failed';

export const TERMINAL_FRAME_MS = 50;
export const EMPTY_HOLD_FRAMES = 4;
export const FADE_IN_FRAMES = 6;
export const SPIN_FRAMES = 24;
export const FINALE_FRAMES = 7;
export const HANDOFF_SPIN_FRAME = 9;

const FINALE_START: Record<Exclude<TerminalOutcome, 'processing'>, number> = {
	approved: SPIN_FRAMES,
	failed: SPIN_FRAMES + FINALE_FRAMES
};

export interface TerminalFrame {
	screen: number | null;
	opacity: number;
	settled: boolean;
}

export interface TerminalTimeline {
	next(outcome: TerminalOutcome, waiting?: boolean): TerminalFrame;
}

export function createTerminalTimeline(): TerminalTimeline {
	let tick = 0;
	let finale: { start: number; step: number } | null = null;

	return {
		next(outcome, waiting = false) {
			if (waiting && tick === 0) return { screen: null, opacity: 0, settled: false };
			const current = tick;
			tick += 1;

			if (finale) {
				finale.step = Math.min(finale.step + 1, FINALE_FRAMES - 1);
				return {
					screen: finale.start + finale.step,
					opacity: 1,
					settled: finale.step === FINALE_FRAMES - 1
				};
			}

			if (current < EMPTY_HOLD_FRAMES) return { screen: null, opacity: 0, settled: false };

			const shown = current - EMPTY_HOLD_FRAMES;
			const spin = shown % SPIN_FRAMES;
			const opacity = Math.min(1, (shown + 1) / FADE_IN_FRAMES);

			if (outcome !== 'processing' && spin === HANDOFF_SPIN_FRAME && opacity === 1) {
				finale = { start: FINALE_START[outcome], step: -1 };
			}

			return { screen: spin, opacity, settled: false };
		}
	};
}
