import { PMS_PROVIDERS, type PmsProvider } from './pmsProviders.ts';

export interface GuideLink {
	readonly label: string;
	readonly href: string;
}

export interface PmsGuide {
	readonly id: string;
	readonly before: readonly string[];
	readonly afterwards: string;
	readonly docs: readonly GuideLink[];
}

export interface GuideProblem {
	readonly shown: string;
	readonly meaning: string;
	readonly fix: string;
}

export const IMPORTED = [
	'Each place’s title, description, address and map pin',
	'Property type, guests, bedrooms, beds and bathrooms',
	'The base nightly price, when it is in US dollars',
	'Up to 20 photos per place'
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
		meaning: 'Better Guests can’t import from that system yet.',
		fix: 'Add your places by hand, or tell us which system you use.'
	}
];

export const PMS_GUIDES: readonly PmsGuide[] = [
	{
		id: 'hostaway',
		before: ['A Hostaway account that can open Settings.'],
		afterwards:
			'Better Guests uses your Account ID and API key to read your places and does not keep them, so there is nothing to disconnect on our side.',
		docs: [{ label: 'Hostaway API documentation', href: 'https://api.hostaway.com/documentation' }]
	},
	{
		id: 'lodgify',
		before: ['A Lodgify account that can open Settings.'],
		afterwards:
			'Better Guests uses your API key to read your places and does not keep it, so there is nothing to disconnect on our side.',
		docs: [{ label: 'Lodgify API documentation', href: 'https://docs.lodgify.com' }]
	},
	{
		id: 'hospitable',
		before: [
			'A Hospitable account on a paid plan. Hospitable says hosts on Essentials need to upgrade to use its public API.',
			'You sign in on Hospitable’s own site. There is no key to copy.'
		],
		afterwards:
			'Better Guests receives a sign-in pass that lasts up to an hour and is not saved. Nothing stays connected after your import.',
		docs: [
			{
				label: 'Hospitable: public API access',
				href: 'https://help.hospitable.com/en/articles/8609392-accessing-the-public-api-with-a-personal-access-token-pat'
			}
		]
	},
	{
		id: 'ownerrez',
		before: ['An OwnerRez account. You sign in on OwnerRez’s own site. There is no key to copy.'],
		afterwards:
			'Better Guests receives a sign-in pass that lasts up to an hour and is not saved. Nothing stays connected after your import.',
		docs: [
			{
				label: 'OwnerRez: how apps connect',
				href: 'https://api.ownerrez.com/help/guides/api-oauth-app'
			}
		]
	}
];

export function guideFor(id: string): { provider: PmsProvider; guide: PmsGuide } | null {
	const guide = PMS_GUIDES.find((entry) => entry.id === id);
	const provider = PMS_PROVIDERS.find((entry) => entry.id === id);
	return guide && provider ? { provider, guide } : null;
}
