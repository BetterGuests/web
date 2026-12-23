import { IMPORTABLE_PROVIDERS } from '#lib/content/pmsProviders.ts';

export interface Pillar {
	art: string;
	title: string;
	text: string;
}

export interface Reason {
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
		title: 'No refunds',
		text: 'Give the discount up front to a vetted guest. No living in fear of bad reviews, late night texts or refunds given against your will.'
	},
	{
		art: '/icons/document.webp',
		title: 'Your rules',
		text: 'Set your house rules and your nightly price. House rules declared up front. No restrictions. Guest chooses based on your rules.'
	},
	{
		art: '/icons/money-bag.webp',
		title: 'Less fees',
		text: '10% to Better Guests. Your direct booking.'
	}
];

export const HOST_REASONS: readonly Reason[] = [
	{
		title: 'No refunds',
		text: 'No surprises. No anxiety over a bad review trashing your score.'
	},
	{
		title: 'More direct bookings',
		text: 'Your house, your rules, your booking.'
	},
	{
		title: 'Lower fees',
		text: 'We take less than the big OTAs. Give the money to the guest instead.'
	},
	{
		title: 'Transparency',
		text: 'Every host and guest gets a public review. No cheating the system.'
	},
	{
		title: 'Good behavior pledge',
		text: 'Guests sign a pledge. Better Guests stops you from being held hostage.'
	},
	{
		title: 'Extra revenue',
		text: 'Bookings you wouldn’t have received otherwise.'
	},
	{
		title: 'Control your business',
		text: 'Direct bookings build your business, not someone else’s.'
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

export const IMPORT_PROVIDERS = IMPORTABLE_PROVIDERS;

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
			'Hostaway, Lodgify, Hospitable and OwnerRez. A PMS is optional: you can also add places yourself.'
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
