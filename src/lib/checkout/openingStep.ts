import type { CheckoutWindow } from '../trips/checkoutWindow.ts';

export type OpeningStep = 'locked' | 'items' | 'leave' | 'review';

export function openingStep(window: CheckoutWindow, photosSent: number): OpeningStep {
	if (window === 'not_yet') return 'locked';
	if (window === 'done') return 'review';
	return photosSent > 0 ? 'leave' : 'items';
}

export type CheckoutEntry = 'checkout' | 'photos';

export type PhotosStep = 'coach' | 'offer' | 'sent';

interface PhotosState {
	readonly toSend: number;
	readonly canEarn: boolean;
	readonly verified: boolean;
}

export function photosStep({ toSend, canEarn, verified }: PhotosState): PhotosStep {
	if (!toSend) return 'sent';
	if (!verified) return 'offer';
	return canEarn ? 'coach' : 'sent';
}
