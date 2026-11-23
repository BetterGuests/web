import { DEFAULT_COUNTRY } from '#lib/auth/countries.ts';
import { normalizePhone } from '#lib/auth/phone.ts';
import type { ContactKind } from '#lib/auth/types.ts';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: string): string | null {
	const trimmed = raw.trim().toLowerCase();
	return EMAIL_PATTERN.test(trimmed) ? trimmed : null;
}

export function normalizeIdentifier(
	kind: ContactKind,
	raw: string,
	country: string = DEFAULT_COUNTRY
): string | null {
	return kind === 'phone' ? normalizePhone(raw, country) : normalizeEmail(raw);
}
