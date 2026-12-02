// Adding and verifying a mobile number with Clerk, the same way
// linkMethods.ts adds an email. Clerk sends the one-time code; the number
// never goes to the BetterGuests server, which reads the verified number
// from Clerk afterwards.
import { clerkFailure } from '#lib/auth/errors.ts';
import type { ClerkUser } from '#lib/auth/types.ts';

export type PhoneResource = ClerkUser['phoneNumbers'][number];

const US_DIGITS = 10;

// toE164 accepts a US number typed any common way, or a full +country
// number, and returns E.164 ("+15555550100"), or "" if it can't.
export function toE164(typed: string): string {
	const trimmed = typed.trim();
	const digits = trimmed.replace(/\D/g, '');
	if (trimmed.startsWith('+')) return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : '';
	if (digits.length === US_DIGITS) return `+1${digits}`;
	if (digits.length === US_DIGITS + 1 && digits.startsWith('1')) return `+${digits}`;
	return '';
}

export function verifiedPhone(user: ClerkUser): PhoneResource | undefined {
	return user.phoneNumbers.find((item) => item.verification.status === 'verified');
}

export async function startAddPhone(user: ClerkUser, number: string): Promise<PhoneResource> {
	const existing = user.phoneNumbers.find((item) => item.phoneNumber === number);
	if (existing?.verification.status === 'verified') return existing;
	const phone = existing ?? (await user.createPhoneNumber({ phoneNumber: number }));
	await phone.prepareVerification();
	return phone;
}

export async function confirmPhoneCode(phone: PhoneResource, code: string): Promise<void> {
	const result = await phone.attemptVerification({ code });
	if (result.verification.status !== 'verified') {
		throw clerkFailure('That code didn’t work. Check it and try again.');
	}
}
