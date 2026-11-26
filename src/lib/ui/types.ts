import type { ResolvedPathname } from '$app/types';

export interface ToastAction {
	readonly label: string;
	readonly href: ResolvedPathname;
}

export type ToastTone = 'error' | 'info';

export interface ToastItem {
	readonly id: number;
	readonly message: string;
	readonly tone: ToastTone;
	readonly action?: ToastAction;
	readonly image?: string;
	readonly check?: boolean;
	readonly badge?: number;
	readonly undo?: () => void;
}

export interface ToastOptions {
	readonly tone?: ToastTone;
	readonly ms?: number;
	readonly action?: ToastAction;
	readonly image?: string;
	readonly check?: boolean;
	readonly badge?: number;
	readonly undo?: () => void;
}

export interface ToastState {
	items: readonly ToastItem[];
}

export interface Debounced<Args extends unknown[]> {
	(...args: Args): void;
	cancel: () => void;
}

export interface StepParams {
	direction?: number;
}
