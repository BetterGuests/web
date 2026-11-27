import { normalizeEmail } from '#lib/auth/contact.ts';

type EmailOwner = { primaryEmailAddress?: { emailAddress: string } | null } | null | undefined;

export function launchEmailOf(user: EmailOwner): string | null {
	const address = user?.primaryEmailAddress?.emailAddress;
	return address ? normalizeEmail(address) : null;
}

export function launchMessage(email: string | null): string {
	return email
		? `Your account is ready. We’ll email ${email} when Better Guests launches.`
		: 'Your account is ready. We’ll let you know when Better Guests launches.';
}
