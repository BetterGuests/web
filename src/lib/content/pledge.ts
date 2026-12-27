export type PledgeRole = 'guest' | 'host';

export interface PledgeWords {
	readonly title: string;
	readonly headline: string;
	readonly intro: string;
	readonly promises: readonly string[];
	readonly rulesTick?: string;
	readonly agree: string;
}

export const PLEDGES: Readonly<Record<PledgeRole, PledgeWords>> = {
	guest: {
		title: 'The guest pledge',
		headline: 'Be the guest every host hopes for.',
		intro: 'A host is about to trust you with their home. Say it with us before you reserve.',
		promises: [
			'I treat this home better than my own.',
			'I follow the house rules and respect the neighbors.',
			'I do not complain about things the listing already told me.',
			'If something is off, I talk to my host first, with kindness.',
			'I leave it cleaner than I found it.'
		],
		rulesTick: 'I agree to follow the house rules and not complain about them.',
		agree: 'I pledge. Reserve'
	},
	host: {
		title: 'The host pledge',
		headline: 'Be the host every guest remembers.',
		intro: 'Guests will trust you with their trip. Say it with us before you list your place.',
		promises: [
			'I list my place exactly as it is, with true photos and a true price.',
			'I keep it clean, safe and ready for every guest.',
			'I answer fast and I answer kindly.',
			'I do not add surprise fees or surprise rules.',
			'I treat every guest like a friend I am glad to have.'
		],
		agree: 'I pledge. List my place'
	}
};

export const PLEDGE_THANKS = {
	title: 'Your pledge',
	message: 'Thank you for being a good host and a better guest.',
	review: 'Read my pledge'
} as const;
