import type { AutoMessage } from '../api/autoMessages.ts';
import type { AutoMessageDraft, AutoMessageTrigger } from './autoMessages.ts';

export interface AutoMessageIdea extends AutoMessageDraft {
	readonly icon: string;
	readonly hint: string;
}

/**
 * Optional messages for the things guests ask about most. Ones that only need
 * details the host already saved start on; ones that need the host to fill in
 * their own words start off, so nothing goes out until they have read it.
 */
export const IDEAS: readonly AutoMessageIdea[] = [
	{
		name: 'Wi-Fi',
		icon: 'wifi',
		hint: 'Network name and password',
		trigger: 'check_in_day',
		private: true,
		enabled: true,
		body: 'Wi-Fi: {wifi_name}\nPassword: {wifi_password}'
	},
	{
		name: 'Door code',
		icon: 'keypad',
		hint: 'The code to get in',
		trigger: 'before_check_in',
		private: true,
		enabled: true,
		body: 'Hi {guest_name}, your entry code is {entry_code}.'
	},
	{
		name: 'Parking',
		icon: 'parking',
		hint: 'Where to park',
		trigger: 'before_check_in',
		private: false,
		enabled: false,
		body: 'Parking: park in the driveway and keep the street clear for neighbors.'
	},
	{
		name: 'Things to do',
		icon: 'map',
		hint: 'Your local favorites',
		trigger: 'before_check_in',
		private: false,
		enabled: false,
		body: 'Hi {guest_name}, a few of my favorite spots near {listing_title}:\n\n1. \n2. \n3. '
	},
	{
		name: 'House rules',
		icon: 'shield',
		hint: 'The basics, kindly',
		trigger: 'booking_confirmed',
		private: false,
		enabled: false,
		body: 'A few house rules so everyone has a great stay: no parties, no smoking indoors, and please be kind to the neighbors.'
	},
	{
		name: 'Pool and spa',
		icon: 'pool',
		hint: 'Hours and how to use it',
		trigger: 'check_in_day',
		private: false,
		enabled: false,
		body: 'The pool and spa are yours to enjoy. Please shower first and keep glass away from the deck.'
	},
	{
		name: 'Quiet hours',
		icon: 'quiet',
		hint: 'When to keep it down',
		trigger: 'check_in_day',
		private: false,
		enabled: false,
		body: 'Quiet hours are 10 PM to 8 AM. Thank you for keeping it calm.'
	},
	{
		name: 'Need help?',
		icon: 'phone',
		hint: 'How to reach you',
		trigger: 'check_in_day',
		private: false,
		enabled: false,
		body: 'If anything comes up, message me here and I will get back to you as soon as I can.'
	}
];

const TRIGGER_ICONS: Readonly<Record<AutoMessageTrigger, string>> = {
	booking_confirmed: 'check',
	before_check_in: 'door',
	check_in_day: 'checkin',
	check_out_eve: 'checkout',
	check_out_day: 'checkout'
};

function same(a: string, b: string): boolean {
	return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function iconFor(message: Pick<AutoMessageDraft, 'name' | 'trigger'>): string {
	return (
		IDEAS.find((idea) => same(idea.name, message.name))?.icon ?? TRIGGER_ICONS[message.trigger]
	);
}

export function remainingIdeas(saved: readonly Pick<AutoMessage, 'name'>[]): AutoMessageIdea[] {
	return IDEAS.filter((idea) => !saved.some((message) => same(message.name, idea.name)));
}
