import { BUNDLE_AMOUNT, BUNDLE_COUNT, MAX_BACK } from '#lib/cashback/constants.ts';
import type { CashbackStep } from '#lib/cashback/types.ts';

const BUNDLE_LOW_AMOUNT = 25;

export const CASHBACK_STEPS: readonly CashbackStep[] = [
	{
		key: 'verify',
		art: 'verify',
		title: 'Get verified once.',
		body: `Show your ID one time. Verified guests can earn up to $${MAX_BACK} back on every stay.`
	},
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
		body: 'They approve each one or ask for a retake. You see their answer right in your trip.'
	},
	{
		key: 'refund',
		art: 'refund',
		title: 'Get money back for each bundle.',
		body: `Finish a bundle and $${BUNDLE_LOW_AMOUNT} to $${BUNDLE_AMOUNT} or more goes back to the card you paid with. There are ${BUNDLE_COUNT} bundles: Kitchen, Beds & towels, and Lock-up.`
	}
];
