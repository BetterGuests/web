export interface PullState {
	pull: number;
	spin: number;
	done: number;
	clock: number;
}

export interface Pull {
	readonly stage: 'idle' | 'drag' | 'cancel' | 'loading' | 'done';
	readonly pull: number;
	drag(reach: number): void;
	release(): void;
	frame(): PullState | null;
}

export function createPull(options: { refresh: () => unknown; now?: () => number }): Pull;
export function useCanvas(context: CanvasRenderingContext2D): void;
export function peekHead(edge: number, state: PullState): void;
export function peekPaws(edge: number, pull: number): void;
export function sealSpinner(x: number, y: number, amount: number, clock: number): void;
