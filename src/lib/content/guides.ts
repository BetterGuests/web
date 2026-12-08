export type GuideId = 'verification';

export type GuideArtName = 'id' | 'scan' | 'confirm';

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
	verification: {
		title: 'ID verification',
		steps: [
			{
				key: 'scan',
				art: 'scan',
				title: 'Photograph your ID.',
				body: 'License, state ID or passport. New Hampshire and Rhode Island residents use a passport, or can ask for a short live video check.'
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
	}
};
