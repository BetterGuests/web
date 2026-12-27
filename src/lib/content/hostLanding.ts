import { IMPORTABLE_PROVIDERS } from '#lib/content/pmsProviders.ts';

export interface Pillar {
	art: string;
	title: string;
	text: string;
}

export interface Reason {
	icon: readonly string[];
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
		text: 'Give the discount up front to a better guest. No living in fear of bad reviews, late night texts or refunds given against your will.'
	},
	{
		art: '/icons/document.webp',
		title: 'Your rules',
		text: 'Set your house rules and your nightly price. House rules declared up front. No restrictions. Guest chooses based on your rules.'
	},
	{
		art: '/icons/money-bag.webp',
		title: 'Keep more of the money',
		text: 'Lower fees than the big booking sites.'
	}
];

export const HOST_REASONS: readonly Reason[] = [
	{
		icon: ['M24 6A18 18 0 0 1 24 42A18 18 0 0 1 24 6Z', 'M11.3 11.3L36.7 36.7'],
		title: 'No refunds',
		text: 'No surprises. No anxiety over a bad review trashing your score.'
	},
	{
		icon: ['M8 11H40V41H8Z', 'M8 19H40', 'M16 6V14M32 6V14', 'M17 30L22 35L31 25'],
		title: 'More direct bookings',
		text: 'Your house, your rules, your booking.'
	},
	{
		icon: [
			'M12 36L36 12',
			'M15 10A5 5 0 0 1 15 20A5 5 0 0 1 15 10Z',
			'M33 28A5 5 0 0 1 33 38A5 5 0 0 1 33 28Z'
		],
		title: 'Lower fees',
		text: 'We take less than the big OTAs. Give the money to the guest instead.'
	},
	{
		icon: [
			'M4 24C10 14 17 10 24 10C31 10 38 14 44 24C38 34 31 38 24 38C17 38 10 34 4 24Z',
			'M24 18A6 6 0 0 1 24 30A6 6 0 0 1 24 18Z'
		],
		title: 'Transparency',
		text: 'Every host and guest gets a public review. No cheating the system.'
	},
	{
		icon: ['M24 5L40 11V23C40 33 33 40 24 43C15 40 8 33 8 23V11Z', 'M16 24L22 30L33 18'],
		title: 'Good behavior pledge',
		text: 'Guests sign a pledge. Better-Guests stops you from being held hostage.'
	},
	{
		icon: ['M6 36L18 24L26 32L42 14', 'M31 14H42V25'],
		title: 'Extra revenue',
		text: 'Bookings you wouldn’t have received otherwise.'
	},
	{
		icon: [
			'M6 14H24M34 14H42',
			'M29 9A5 5 0 0 1 29 19A5 5 0 0 1 29 9Z',
			'M6 34H12M22 34H42',
			'M17 29A5 5 0 0 1 17 39A5 5 0 0 1 17 29Z'
		],
		title: 'Control your business',
		text: 'Direct bookings build your business, not someone else’s.'
	}
];

export const GUEST_REASONS: readonly Reason[] = [
	{
		icon: ['M8 24L25 7H41V23L24 40Z', 'M33 12A3 3 0 0 1 33 18A3 3 0 0 1 33 12Z'],
		title: 'Discount up front',
		text: 'Good guests pay less from the start.'
	},
	{
		icon: ['M11 6H37V42L30.5 37L24 42L17.5 37L11 42Z', 'M18 16H30M18 25H30'],
		title: 'No service fee',
		text: 'The price isn’t padded with a guest fee.'
	},
	{
		icon: ['M6 13L10 17L17 9', 'M6 31L10 35L17 27', 'M24 13H42M24 31H42'],
		title: 'No surprise rules',
		text: 'See the house rules before you book.'
	},
	{
		icon: ['M24 6L29.5 17.5L42 19.3L33 28.1L35.1 40.6L24 34.7L12.9 40.6L15 28.1L6 19.3L18.5 17.5Z'],
		title: 'Honest reviews',
		text: 'Hosts get public reviews too.'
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
		question: 'Why book on Better-Guests?',
		answer:
			'Good guests shouldn’t pay for bad ones. Get your discount up front, with no service fee. See the house rules and honest reviews before you book. In return, you promise to respect the home, follow the rules and not ask for refunds. Travel insurance is a smart idea in case your plans change.'
	},
	{
		question: 'Why list on Better-Guests?',
		answer:
			'Big OTAs reward bad guests to get them to book on their platform, giving them your money or pressuring you to pay to avoid a bad review. We fix that. Rent to hosts or better guests only. Bookings are received as a direct booking that you fully control. Guests are incentivized to book here by receiving discounted rates in exchange for low maintenance stays. All reviews are fully transparent and house rules are provided before the booking is secured. Save money on OTA fees, pressured refunds, item theft, property damage, and inability to secure future bookings.'
	},
	{
		question: 'What does it cost?',
		answer:
			'Listing is free. You pay 10% of the stay price on each confirmed booking, not counting the cleaning fee. Guests pay no service fee.'
	},
	{
		question: 'What rate should I list?',
		answer: 'Whatever you choose. You set your own price.'
	},
	{
		question: 'How do guest discounts work?',
		answer:
			'Choose your guest discount and entice them to stay at your place. Guests promise not to ask for refunds, trash your home, or hold you hostage during the stay.'
	},
	{
		question: 'Which PMS can I connect?',
		answer:
			'Hospitable. You need it to list, because guests pay on its checkout page. More systems come when they share theirs.'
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
