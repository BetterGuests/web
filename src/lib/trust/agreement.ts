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
		body: 'If you, or anyone you bring, damages the home or leaves it needing more than normal cleaning, you agree to pay the reasonable cost. The host must report it within 14 days of check-out with photos or receipts. We tell you what is claimed and why, and you can respond before anything is charged.'
	},
	{
		heading: 'Your card',
		body: 'You authorize BetterGuests to charge the card you booked with for an amount you agreed to or that we decided after reviewing both sides under this agreement. We email you a receipt for every charge. This does not limit your rights with your card’s issuer.'
	},
	{
		heading: 'Your account',
		body: 'Your account is for you alone. We check a verified mobile number for every guest, and sometimes an ID. If you break this agreement seriously, we may close your account and refuse new accounts linked to the same phone or card.'
	}
];
