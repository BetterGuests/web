import { CASHBACK_STEPS } from '#lib/cashback/cashbackSteps.ts';
import type { CashbackArt } from '#lib/cashback/types.ts';

export type GuideId = 'cashback' | 'verification' | 'disputes';

export type GuideArtName =
	CashbackArt | 'id' | 'scan' | 'confirm' | 'flag' | 'evidence' | 'decision';

export interface GuideStep {
	readonly key: string;
	readonly art: GuideArtName;
	readonly title: string;
	readonly body: string;
}

export interface Guide {
	readonly title: string;
	readonly steps: readonly GuideStep[];
}

export const GUIDES: Readonly<Record<GuideId, Guide>> = {
	cashback: { title: 'How cashback works', steps: CASHBACK_STEPS },
	verification: {
		title: 'ID verification',
		steps: [
			{
				key: 'scan',
				art: 'scan',
				title: 'Photograph your ID.',
				body: 'License, state ID or passport. New Hampshire and Rhode Island residents use a passport.'
			},
			{
				key: 'review',
				art: 'id',
				title: 'Our team reviews it.',
				body: 'Photos are deleted after the decision.'
			},
			{
				key: 'confirm',
				art: 'confirm',
				title: 'Hosts never see your ID.',
				body: 'Hosts see only that it was reviewed. We ask again after a year.'
			}
		]
	},
	disputes: {
		title: 'How photo review works',
		steps: [
			{
				key: 'flag',
				art: 'flag',
				title: 'Your host decides on chore photos.',
				body: 'Hosts can reject a photo, with a reason, up to 72 hours after checkout.'
			},
			{
				key: 'evidence',
				art: 'evidence',
				title: 'A rejection comes with a reason.',
				body: 'Your trip shows it. There is no appeal.'
			},
			{
				key: 'decision',
				art: 'decision',
				title: 'No answer means it counts.',
				body: 'Cash back goes to the card you paid with after review closes. Damage is not part of photo review.'
			}
		]
	}
};
