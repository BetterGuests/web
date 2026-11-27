import type { TripRole } from '#lib/trips/types.ts';

export const RATING_WORDS = ['Not good', 'Could be better', 'Okay', 'Good', 'Loved it'] as const;

const GOOD_RATING = 4;

const PROMPTS: Readonly<Record<TripRole, { good: readonly string[]; poor: readonly string[] }>> = {
	guest: {
		good: [
			'Spotless and comfy.',
			'Just like the photos.',
			'Easy check-in.',
			'The host replied fast.',
			'Great spot.'
		],
		poor: [
			'It needed a better clean.',
			'Not quite like the photos.',
			'Check-in was hard.',
			'The host was hard to reach.'
		]
	},
	host: {
		good: [
			'Left the place spotless.',
			'Easy to talk to.',
			'Followed the house rules.',
			'Welcome back any time.'
		],
		poor: ['Left a mess behind.', 'Broke the house rules.', 'Hard to reach.', 'Left late.']
	}
};

export function reviewPrompts(role: TripRole, rating: number): readonly string[] {
	const set = PROMPTS[role];
	return rating >= GOOD_RATING ? set.good : set.poor;
}
