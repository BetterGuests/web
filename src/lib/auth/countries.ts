import type { Country, CountryList } from '#lib/auth/types.ts';

export const DEFAULT_COUNTRY = 'US';
export const NANP_DIAL = '1';

const REGIONAL_INDICATOR_A = 0x1f1e6;
const LETTER_A = 65;

const LISTED: readonly Country[] = [
	{ code: 'AR', name: 'Argentina', dial: '54', trunkZero: false },
	{ code: 'AU', name: 'Australia', dial: '61', trunkZero: true },
	{ code: 'AT', name: 'Austria', dial: '43', trunkZero: true },
	{ code: 'BE', name: 'Belgium', dial: '32', trunkZero: true },
	{ code: 'BR', name: 'Brazil', dial: '55', trunkZero: true },
	{ code: 'CL', name: 'Chile', dial: '56', trunkZero: false },
	{ code: 'CN', name: 'China', dial: '86', trunkZero: false },
	{ code: 'CO', name: 'Colombia', dial: '57', trunkZero: false },
	{ code: 'CR', name: 'Costa Rica', dial: '506', trunkZero: false },
	{ code: 'CZ', name: 'Czechia', dial: '420', trunkZero: false },
	{ code: 'DK', name: 'Denmark', dial: '45', trunkZero: false },
	{ code: 'EG', name: 'Egypt', dial: '20', trunkZero: true },
	{ code: 'FI', name: 'Finland', dial: '358', trunkZero: true },
	{ code: 'FR', name: 'France', dial: '33', trunkZero: true },
	{ code: 'DE', name: 'Germany', dial: '49', trunkZero: true },
	{ code: 'GR', name: 'Greece', dial: '30', trunkZero: false },
	{ code: 'HK', name: 'Hong Kong', dial: '852', trunkZero: false },
	{ code: 'HU', name: 'Hungary', dial: '36', trunkZero: false },
	{ code: 'IN', name: 'India', dial: '91', trunkZero: true },
	{ code: 'ID', name: 'Indonesia', dial: '62', trunkZero: true },
	{ code: 'IE', name: 'Ireland', dial: '353', trunkZero: true },
	{ code: 'IL', name: 'Israel', dial: '972', trunkZero: true },
	{ code: 'IT', name: 'Italy', dial: '39', trunkZero: false },
	{ code: 'JP', name: 'Japan', dial: '81', trunkZero: true },
	{ code: 'KE', name: 'Kenya', dial: '254', trunkZero: true },
	{ code: 'MY', name: 'Malaysia', dial: '60', trunkZero: true },
	{ code: 'MX', name: 'Mexico', dial: '52', trunkZero: false },
	{ code: 'NL', name: 'Netherlands', dial: '31', trunkZero: true },
	{ code: 'NZ', name: 'New Zealand', dial: '64', trunkZero: true },
	{ code: 'NG', name: 'Nigeria', dial: '234', trunkZero: true },
	{ code: 'NO', name: 'Norway', dial: '47', trunkZero: false },
	{ code: 'PE', name: 'Peru', dial: '51', trunkZero: false },
	{ code: 'PH', name: 'Philippines', dial: '63', trunkZero: true },
	{ code: 'PL', name: 'Poland', dial: '48', trunkZero: false },
	{ code: 'PT', name: 'Portugal', dial: '351', trunkZero: false },
	{ code: 'RO', name: 'Romania', dial: '40', trunkZero: true },
	{ code: 'SG', name: 'Singapore', dial: '65', trunkZero: false },
	{ code: 'ZA', name: 'South Africa', dial: '27', trunkZero: true },
	{ code: 'KR', name: 'South Korea', dial: '82', trunkZero: true },
	{ code: 'ES', name: 'Spain', dial: '34', trunkZero: false },
	{ code: 'SE', name: 'Sweden', dial: '46', trunkZero: true },
	{ code: 'CH', name: 'Switzerland', dial: '41', trunkZero: true },
	{ code: 'TH', name: 'Thailand', dial: '66', trunkZero: true },
	{ code: 'TR', name: 'Türkiye', dial: '90', trunkZero: true },
	{ code: 'UA', name: 'Ukraine', dial: '380', trunkZero: true },
	{ code: 'AE', name: 'United Arab Emirates', dial: '971', trunkZero: true },
	{ code: 'GB', name: 'United Kingdom', dial: '44', trunkZero: true },
	{ code: 'VN', name: 'Vietnam', dial: '84', trunkZero: true }
];

export const COUNTRIES: CountryList = [
	{ code: 'US', name: 'United States', dial: NANP_DIAL, trunkZero: false },
	{ code: 'CA', name: 'Canada', dial: NANP_DIAL, trunkZero: false },
	...LISTED
];

export function findCountry(code: string | undefined | null): Country {
	return COUNTRIES.find((country) => country.code === code) ?? COUNTRIES[0];
}

export function countryFlag(code: string): string {
	return Array.from(code.toUpperCase(), (letter) =>
		String.fromCodePoint(REGIONAL_INDICATOR_A + letter.charCodeAt(0) - LETTER_A)
	).join('');
}
