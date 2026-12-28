import { PMS_PROVIDERS, type PmsProvider } from './pmsProviders.ts';

export interface GuideLink {
	readonly label: string;
	readonly href: string;
}

export interface GuidePicture {
	readonly picture: string;
	readonly alt: string;
	readonly text: string;
}

export interface PmsGuide {
	readonly id: string;
	readonly before: readonly string[];
	readonly afterwards: string;
	readonly docs: readonly GuideLink[];
	readonly walkthrough?: readonly GuidePicture[];
}

export interface GuideProblem {
	readonly shown: string;
	readonly meaning: string;
	readonly fix: string;
}

export const IMPORTED = [
	'Each place’s title, description, address and map pin',
	'Property type, guests, bedrooms, beds and bathrooms',
	'A typical nightly price from your calendar’s open nights, when it is in US dollars',
	'Up to 50 photos per place'
] as const;

export const NOT_IMPORTED = [
	'Calendars and blocked dates',
	'Reservations, guest messages and seasonal rates',
	'Later changes in your property system: importing copies places once'
] as const;

export const LIMITS = [
	'Imported places arrive as drafts. Nothing is published until you publish it.',
	'Up to 100 places are read from your account, and up to 25 are imported at a time.',
	'A place with the same name and city as one you already have is skipped.'
] as const;

export const ID_CHECK_NOTE = 'Importing needs an ID check, which lasts a year.';

export const PROBLEMS: readonly GuideProblem[] = [
	{
		shown: 'That system refused those details, check them and try again.',
		meaning: 'Your property system said the key or ID is wrong, expired or removed.',
		fix: 'Copy them again from your property system. If you no longer have the key, make a new one there.'
	},
	{
		shown: 'That sign in ran out, connect again.',
		meaning: 'The sign-in pass lasts up to an hour and is used for that visit only.',
		fix: 'Choose your system again and sign in once more.'
	},
	{
		shown: 'That system is asking us to slow down, try again in a few minutes.',
		meaning: 'Your property system limits how often apps can read your account.',
		fix: 'Wait a few minutes, then try once. Retrying quickly makes the wait longer.'
	},
	{
		shown: 'You’ve tried a few times. Wait a few minutes, then check again.',
		meaning: 'Better Guests limits imports to 10 an hour per account.',
		fix: 'Wait, then import the places you still need in one go.'
	},
	{
		shown: 'We could not read from that system, try again.',
		meaning: 'Your property system did not answer in time or sent something we could not read.',
		fix: 'Try again in a minute. If it keeps happening, email us and name your system.'
	},
	{
		shown: 'That property system is not supported.',
		meaning: 'Better Guests can only connect a system that shares its checkout page.',
		fix: 'Tell us which system you use.'
	}
];

export const PMS_GUIDES: readonly PmsGuide[] = [
	{
		id: 'hospitable',
		before: [
			'A Hospitable account on a paid plan. Hospitable says hosts on Essentials need to upgrade to use its public API.',
			'Hospitable Direct switched on, because guests pay on your Hospitable checkout page.',
			'You must be the account owner or a teammate with full access, and have at least one listing connected.'
		],
		afterwards:
			'Better Guests locks your token with a key only our server holds, so no one at Better Guests can read it and it is never shown again. It stays saved so Better Guests can keep asking Hospitable for your prices, your calendar, and the bookings and messages of guests we sent you. Remove it from the import step at any time, or delete it in Hospitable under API access. Hospitable tokens last a year.',
		walkthrough: [
			{
				picture: '/help/hospitable/step-1-settings.webp',
				alt: 'Hospitable with the Settings gear marked at the bottom of the left menu.',
				text: 'In Hospitable, open Settings, the gear at the bottom left, then Integrations.'
			},
			{
				picture: '/help/hospitable/step-2-api-access.webp',
				alt: 'The Integrations page with API access marked under Tools.',
				text: 'Scroll down to Tools and choose API access.'
			},
			{
				picture: '/help/hospitable/step-3-add-new.webp',
				alt: 'The API access page with the Add new button marked at the top right.',
				text: 'Choose Add new.'
			},
			{
				picture: '/help/hospitable/step-4-select-name.webp',
				alt: 'A new token with its name, new-access-token, selected and marked.',
				text: 'Select the name of the new token.'
			},
			{
				picture: '/help/hospitable/step-5-name-it.webp',
				alt: 'The same token with its name changed to Better Guests.',
				text: 'Type Better Guests as the name, then leave Read and Write ticked, so guests can open your checkout page.'
			},
			{
				picture: '/help/hospitable/step-6-copy-token.webp',
				alt: 'The hidden access token and its copy button marked.',
				text: 'Select the copy button to copy the token.'
			},
			{
				picture: '/help/hospitable/step-7-paste.svg',
				alt: 'The Personal access token field marked in Better Guests, above Find my places.',
				text: 'Paste it into the Personal access token field in Better Guests and choose Find my places.'
			}
		],
		docs: [
			{
				label: 'Hospitable: public API access',
				href: 'https://help.hospitable.com/en/articles/8609392-accessing-the-public-api-with-a-personal-access-token-pat'
			}
		]
	}
];

export function guideFor(id: string): { provider: PmsProvider; guide: PmsGuide } | null {
	const guide = PMS_GUIDES.find((entry) => entry.id === id);
	const provider = PMS_PROVIDERS.find((entry) => entry.id === id);
	return guide && provider ? { provider, guide } : null;
}
