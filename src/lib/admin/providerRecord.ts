const PERSONA_INQUIRY_URL = 'https://app.withpersona.com/dashboard/inquiries/';
const STRIPE_SESSION_URL = 'https://dashboard.stripe.com/identity/verification-sessions/';
const STRIPE_SESSION_PREFIX = 'vs_';

export function providerRecord(inquiryId: string): { name: string; href: string } {
	const stripe = inquiryId.startsWith(STRIPE_SESSION_PREFIX);
	const base = stripe ? STRIPE_SESSION_URL : PERSONA_INQUIRY_URL;
	return {
		name: stripe ? 'Stripe' : 'Persona',
		href: `${base}${encodeURIComponent(inquiryId)}`
	};
}
