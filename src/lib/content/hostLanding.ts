import { PMS_PROVIDERS } from '#lib/content/pmsProviders.ts';

export interface Pillar {
	art: string;
	title: string;
	text: string;
}

export interface Step {
	art: string;
	title: string;
	text: string;
}

export interface FaqItem {
	question: string;
	answer: string;
}

export const PILLARS: readonly Pillar[] = [
	{
		art: '/icons/verified-shield.png',
		title: 'Verified guests',
		text: 'Every guest has a profile and a score. See both before you say yes.'
	},
	{
		art: '/icons/deal-tag.webp',
		title: 'Guest discounts',
		text: 'Pick a percent off for each guest tier. Better guests pay less.'
	},
	{
		art: '/icons/document.webp',
		title: 'Your rules',
		text: 'Set your house rules and your nightly price.'
	},
	{
		art: '/icons/money-bag.webp',
		title: 'One fee',
		text: '10% of each confirmed booking plus 30¢, billed to you. Guests pay no service fee.'
	}
];

export const STEPS: readonly Step[] = [
	{
		art: '/icons/house.webp',
		title: 'List for free',
		text: 'Connect your PMS and import your places.'
	},
	{
		art: '/icons/document.webp',
		title: 'Set your terms',
		text: 'Choose your prices, house rules and guest discounts.'
	},
	{
		art: '/icons/key-tag.png',
		title: 'Get bookings',
		text: 'Guests find your place and book it.'
	},
	{
		art: '/icons/chat-bubble.webp',
		title: 'Keep the guest',
		text: 'Message guests and welcome them back.'
	}
];

export const IMPORT_PROVIDERS = PMS_PROVIDERS.filter(
	(provider) => provider.connection !== undefined || provider.signIn === true
);

export const FAQ: readonly FaqItem[] = [
	{
		question: 'What does it cost?',
		answer:
			'Listing is free. You pay 10% of each confirmed booking plus 30¢. Guests pay no service fee.'
	},
	{
		question: 'What rate should I list?',
		answer: 'Whatever you choose. You set your own price.'
	},
	{
		question: 'How do guest discounts work?',
		answer:
			'Pick a percent off for each guest tier. Better guests get more off. You see a guest’s score before you accept.'
	},
	{
		question: 'Which PMS can I connect?',
		answer:
			'Hostaway, Guesty, Lodgify, Hospitable and OwnerRez. Hosts list through a PMS, and your PMS collects guest payments.'
	},
	{
		question: 'Can my AI agent connect it for me?',
		answer:
			'Yes. Copy the setup prompt from the connect step and paste it into your agent. It finds your keys and imports your places. You sign in and approve.'
	},
	{
		question: 'Can I also list on Airbnb or Vrbo?',
		answer: 'Yes. Keep every channel you use.'
	},
	{
		question: 'Can I pause or remove a listing?',
		answer: 'Yes. Do it from your dashboard any time.'
	}
];
