import type { GuideId } from '#lib/content/guides.ts';
import type { HowItWorksState } from '#lib/content/types.ts';

export const howItWorks: HowItWorksState = $state({ isOpen: false, guide: 'cashback' });

export function openHowItWorks(guide: GuideId = 'cashback'): void {
	howItWorks.guide = guide;
	howItWorks.isOpen = true;
}

export function closeHowItWorks(): void {
	howItWorks.isOpen = false;
}
