import { readString } from '#lib/api/json.ts';
import { normalizeEmail } from '#lib/auth/contact.ts';
import type { ClerkUser, RememberedUser } from '#lib/auth/types.ts';

const STORAGE_KEY = 'bg.auth.remembered';
const MASK_CHAR = '•';

export function maskEmail(email: string): string {
	const at = email.lastIndexOf('@');
	if (at < 1) return email;
	return `${email.charAt(0)}${MASK_CHAR.repeat(3)}${email.slice(at)}`;
}

export function rememberedFromUser(user: ClerkUser | null | undefined): RememberedUser | null {
	const email = user?.primaryEmailAddress?.emailAddress;
	if (!user || !email) return null;
	return {
		firstName: (user.firstName ?? '').trim(),
		avatarUrl: user.hasImage ? user.imageUrl : '',
		masked: maskEmail(email),
		identifier: email
	};
}

export function readRemembered(): RememberedUser | null {
	try {
		const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
		const masked = readString(parsed, 'masked');
		const identifier = readString(parsed, 'identifier');
		if (!masked || (identifier !== '' && !normalizeEmail(identifier))) return null;
		return {
			firstName: readString(parsed, 'firstName'),
			avatarUrl: readString(parsed, 'avatarUrl'),
			masked,
			identifier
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
