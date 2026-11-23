import { DEFAULT_COUNTRY, NANP_DIAL, findCountry } from '#lib/auth/countries.ts';
import type { Country } from '#lib/auth/types.ts';

const NANP_NATIONAL_DIGITS = 10;
const MIN_INTERNATIONAL_DIGITS = 8;
const MAX_INTERNATIONAL_DIGITS = 15;

function international(digits: string): string | null {
	const valid =
		digits.length >= MIN_INTERNATIONAL_DIGITS && digits.length <= MAX_INTERNATIONAL_DIGITS;
	return valid ? `+${digits}` : null;
}

function nationalDigits(digits: string, country: Country): string {
	if (country.dial === NANP_DIAL) {
		return digits.length === NANP_NATIONAL_DIGITS + 1 && digits.startsWith(NANP_DIAL)
			? digits.slice(1)
			: digits;
	}
	return country.trunkZero && digits.startsWith('0') ? digits.slice(1) : digits;
}

export function normalizePhone(raw: string, countryCode: string = DEFAULT_COUNTRY): string | null {
	const trimmed = raw.trim();
	const digits = trimmed.replace(/\D/g, '');
	if (trimmed.startsWith('+')) return international(digits);
	if (!digits) return null;
	const country = findCountry(countryCode);
	const national = nationalDigits(digits, country);
	if (country.dial === NANP_DIAL) {
		return national.length === NANP_NATIONAL_DIGITS ? `+${NANP_DIAL}${national}` : null;
	}
	return international(`${country.dial}${national}`);
}
