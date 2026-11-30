import { BUNDLE_AMOUNT, BUNDLE_COUNT } from '#lib/cashback/constants.ts';
import type { CashbackStep } from '#lib/cashback/types.ts';

export const CASHBACK_STEPS: readonly CashbackStep[] = [
	{
		key: 'tasks',
		art: 'tasks',
		title: 'Do small jobs before you leave.',
		body: 'Run the dishwasher. Strip the beds. Take out the trash. Snap a photo of each one.'
	},
	{
		key: 'review',
		art: 'review',
		title: 'Your host checks the photos.',
		body: 'They have 72 hours after checkout to reject one, with a reason. If they say nothing, it counts.'
	},
	{
		key: 'refund',
		art: 'refund',
		title: 'Get money back for each photo.',
		body: `Each photo that counts earns its share of a bundle, usually $${BUNDLE_AMOUNT} a bundle, up to 25% of what you paid. If you paid a cleaning fee, each photo earns back its share of that fee instead. It goes back to your card after review closes. There are up to ${BUNDLE_COUNT} bundles: Kitchen, Beds & towels, and Lock-up.`
	}
];
