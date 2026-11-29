import type { CheckoutWindow } from '../trips/checkoutWindow.ts';

export type OpeningStep = 'locked' | 'items' | 'leave' | 'review';

export function openingStep(window: CheckoutWindow, photosSent: number): OpeningStep {
	if (window === 'not_yet') return 'locked';
	if (window === 'done') return 'review';
	return photosSent > 0 ? 'leave' : 'items';
}
