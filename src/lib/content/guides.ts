import { CASHBACK_STEPS } from '#lib/cashback/cashbackSteps.ts';
import type { CashbackArt } from '#lib/cashback/types.ts';

export type GuideId = 'cashback' | 'verification' | 'disputes';

export type GuideArtName =
	| CashbackArt
	| 'id'
	| 'scan'
	| 'selfie'
	| 'confirm'
	| 'delete'
	| 'flag'
	| 'evidence'
	| 'team'
	| 'decision';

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
		title: 'How verification works',
		steps: [
			{
				key: 'scan',
				art: 'scan',
				title: 'Scan your ID once.',
				body: 'Hold up a government ID. It takes about two minutes, and you only do it one time.'
			},
			{
				key: 'selfie',
				art: 'selfie',
				title: 'Take a quick selfie.',
				body: 'We check that your face matches your ID photo, so everyone on Better Guests is who they say they are.'
			},
			{
				key: 'confirm',
				art: 'confirm',
				title: 'Hosts see a confirmation, nothing more.',
				body: 'They see “ID matched · 6 stays · 5.0”. Never your ID, your selfie or your address.'
			},
			{
				key: 'delete',
				art: 'delete',
				title: 'Your scans get deleted.',
				body: 'ID images and face templates are deleted within 30 days, or sooner when you ask. The one exception is a court warrant or subpoena for a single ID. We never sell them.'
			}
		]
	},
	disputes: {
		title: 'How disputes get resolved',
		steps: [
			{
				key: 'flag',
				art: 'flag',
				title: 'Either side can raise a problem.',
				body: 'A host who disagrees with a photo, or a guest who disagrees with a decision, can flag it from the trip.'
			},
			{
				key: 'evidence',
				art: 'evidence',
				title: 'Both sides show their proof.',
				body: 'Task photos, timestamps and messages are all in one place. Everyone sees the same record.'
			},
			{
				key: 'team',
				art: 'team',
				title: 'Our team takes a fresh look.',
				body: 'A person on our team reviews it. Not the host alone, and not the guest alone.'
			},
			{
				key: 'decision',
				art: 'decision',
				title: 'You get a clear answer.',
				body: 'We tell both sides what we decided and why. If the guest was right, the cashback goes back to their card.'
			}
		]
	}
};
