import { BUNDLE_AMOUNT } from '#lib/cashback/constants.ts';
import type { CashbackStep } from '#lib/cashback/types.ts';

export const CASHBACK_STEPS: readonly CashbackStep[] = [
	{
		key: 'tasks',
		art: 'tasks',
		title: 'Do checkout jobs.',
		body: 'Send photos within 24 hours after checkout. Verified ID required.'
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
		title: 'Get money back.',
		body: `Each photo that counts earns its share of a bundle, usually $${BUNDLE_AMOUNT} a bundle, up to 25% of what you paid. With a cleaning fee, photos earn back that fee instead. Paid to your card after review closes.`
	}
];
