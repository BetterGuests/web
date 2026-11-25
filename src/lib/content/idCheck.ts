import type { GuideArtName } from '#lib/content/guides.ts';

export interface IdCheckPage {
	readonly key: string;
	readonly art: GuideArtName;
	readonly title: string;
	readonly body: string;
}

const INTRO_BODY =
	'Show us a photo ID and a selfie. We match them so hosts and guests know who is who. It takes about 3 minutes.';

const REPLACE_BODY =
	'Use a different ID. Your current check stays active until the new one passes.';

export function idCheckPages(replace: boolean): readonly [IdCheckPage, ...IdCheckPage[]] {
	return [
		{
			key: 'intro',
			art: 'id',
			title: replace ? 'Change your ID' : 'Verify to earn it back',
			body: replace ? REPLACE_BODY : INTRO_BODY
		},
		{
			key: 'confirm',
			art: 'confirm',
			title: 'Confirm it is you',
			body: 'We may text a code to your phone to make sure this is your number.'
		},
		{
			key: 'scan',
			art: 'scan',
			title: 'Scan your ID',
			body: 'A license, passport or ID card. Good light and no glare works best.'
		},
		{
			key: 'selfie',
			art: 'selfie',
			title: 'Take a selfie',
			body: 'One quick photo so we can match your face to your ID.'
		}
	];
}
