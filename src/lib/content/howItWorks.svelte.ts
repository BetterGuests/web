import type { HowItWorksState } from '#lib/content/types.ts';

export const howItWorks: HowItWorksState = $state({ isOpen: false });

export function openHowItWorks(): void {
	howItWorks.isOpen = true;
}

export function closeHowItWorks(): void {
	howItWorks.isOpen = false;
}
