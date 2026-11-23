import { readField, readString } from '#lib/api/json.ts';
import type { ClerkUser, ContactKind, PrimaryContact, RememberedUser } from '#lib/auth/types.ts';

const STORAGE_KEY = 'bg.auth.remembered';
const MASK_CHAR = '•';
const PHONE_VISIBLE_DIGITS = 4;

export function maskEmail(email: string): string {
	const at = email.lastIndexOf('@');
	if (at < 1) return email;
	return `${email.charAt(0)}${MASK_CHAR.repeat(3)}${email.slice(at)}`;
}

export function maskPhone(phone: string): string {
	const digits = phone.replace(/\D/g, '');
	if (digits.length < PHONE_VISIBLE_DIGITS) return phone;
	return `${MASK_CHAR.repeat(3)} ${MASK_CHAR.repeat(3)} ${digits.slice(-PHONE_VISIBLE_DIGITS)}`;
}

export function maskIdentifier(kind: ContactKind, identifier: string): string {
	return kind === 'email' ? maskEmail(identifier) : maskPhone(identifier);
}

function primaryContact(user: ClerkUser): PrimaryContact | null {
	const email = user.primaryEmailAddress?.emailAddress;
	if (email) return { kind: 'email', identifier: email };
	const phone = user.primaryPhoneNumber?.phoneNumber;
	if (phone) return { kind: 'phone', identifier: phone };
	return null;
}

export function rememberedFromUser(user: ClerkUser | null | undefined): RememberedUser | null {
	if (!user) return null;
	const contact = primaryContact(user);
	if (!contact) return null;
	return {
		firstName: (user.firstName ?? '').trim(),
		avatarUrl: user.hasImage ? user.imageUrl : '',
		masked: maskIdentifier(contact.kind, contact.identifier),
		kind: contact.kind,
		identifier: contact.identifier
	};
}

export function readRemembered(): RememberedUser | null {
	try {
		const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
		const masked = readString(parsed, 'masked');
		const kind = readField(parsed, 'kind');
		if (!masked || (kind !== 'email' && kind !== 'phone')) return null;
		return {
			firstName: readString(parsed, 'firstName'),
			avatarUrl: readString(parsed, 'avatarUrl'),
			masked,
			kind,
			identifier: readString(parsed, 'identifier')
		};
	} catch {
		return null;
	}
}

export function writeRemembered(remembered: RememberedUser): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(remembered));
	} catch {
		return;
	}
}

export function clearRemembered(): void {
	try {
		localStorage.removeItem(STORAGE_KEY);
	} catch {
		return;
	}
}
