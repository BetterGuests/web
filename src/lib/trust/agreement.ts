// The guest agreement every guest accepts before their first booking under
// progressive verification (server: internal/trust, AgreementVersion).
//
// AGREEMENT_VERSION must equal the server's trust.AgreementVersion. Change
// both, together, whenever any word below changes: the server records the
// version each guest accepted, and refuses an outdated one.
//
// Draft wording, written by an engineer. NOT reviewed by a lawyer.
// docs/trust/GUEST_AGREEMENT.md in the server repo tracks the review.

export const AGREEMENT_VERSION = 'guest-agreement-2026-11-30';

export interface AgreementSection {
	readonly heading: string;
	readonly body: string;
}

export const AGREEMENT_TITLE = 'BetterGuests guest agreement';

export const AGREEMENT_SECTIONS: readonly AgreementSection[] = [
	{
		heading: 'You book for yourself',
		body: 'You are booking for yourself and will be staying. You are responsible for everyone you bring, and the number of guests will not go over what the listing allows.'
	},
	{
		heading: 'House rules',
		body: 'You will follow the listing’s house rules and the law, including rules on noise, parties, smoking and pets.'
	},
	{
		heading: 'Damage and extra cleaning',
		body: 'If you, or anyone you bring, damages the home or leaves it needing more than normal cleaning, you are responsible for the reasonable cost of repair or cleaning. If a host reports damage, we send you an itemized notice with photos or estimates, and you can respond or get your own repair estimate before anything is decided.'
	},
	{
		heading: 'Paying for damage',
		body: 'We never charge your card for damage without asking you first. Paying by card is optional: you can choose another way to pay. If you choose your card, you approve the exact amount, and we email you a receipt. This doesn’t limit your rights with your card’s issuer.'
	},
	{
		heading: 'Your account',
		body: 'Your account is for you alone. We check a verified mobile number for every guest, and sometimes an ID. If you break this agreement seriously, we may close your account and refuse new accounts linked to the same phone or card.'
	}
];
