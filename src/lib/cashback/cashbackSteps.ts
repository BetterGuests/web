import { BUNDLE_AMOUNT, BUNDLE_COUNT, MAX_BACK } from '#lib/cashback/constants.ts';
import type { CashbackStep } from '#lib/cashback/types.ts';

export const CASHBACK_STEPS: readonly CashbackStep[] = [
	{
		key: 'tasks',
		art: 'tasks',
		title: 'Do small jobs before you leave.',
		body: 'Run the dishwasher. Strip the beds. Take out the trash. Snap a photo of each one.'
	},
	{
		key: 'verify',
		art: 'verify',
		title: 'Get verified once.',
		body: `Show your ID one time. Verified guests can earn up to $${MAX_BACK} back on every stay.`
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
		title: 'Get money back for each bundle.',
		body: `Each finished bundle earns $${BUNDLE_AMOUNT}, up to 25% of what you paid. It goes back to your card after review closes. There are ${BUNDLE_COUNT} bundles: Kitchen, Beds & towels, and Lock-up.`
	}
];
