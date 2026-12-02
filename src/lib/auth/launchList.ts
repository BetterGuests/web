import { normalizeEmail } from '#lib/auth/contact.ts';

type EmailOwner = { primaryEmailAddress?: { emailAddress: string } | null } | null | undefined;

export function launchEmailOf(user: EmailOwner): string | null {
	const address = user?.primaryEmailAddress?.emailAddress;
	return address ? normalizeEmail(address) : null;
}

export function launchMessage(email: string | null): string {
	return email ? `We’ll email ${email} at launch.` : 'We’ll email you at launch.';
}
