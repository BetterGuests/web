import type { CheckoutWindow } from '../trips/checkoutWindow.ts';

export type OpeningStep = 'locked' | 'items' | 'offer' | 'review';

/**
 * Where checkout starts. Photos come after check out, so a guest who has left
 * and still has photos to send opens on the photo offer.
 */
export function openingStep(window: CheckoutWindow, photosToSend: boolean): OpeningStep {
	if (window === 'not_yet') return 'locked';
	if (window === 'done') return photosToSend ? 'offer' : 'review';
	return 'items';
}
