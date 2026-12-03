import { normalizeEmail } from '#lib/auth/contact.ts';
import { PMS_PROVIDERS } from '#lib/content/pmsProviders.ts';

export interface OnboardingStep {
	id: 'join' | 'import' | 'standards' | 'subscribe' | 'review';
	label: string;
}

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
	{ id: 'join', label: 'Join' },
	{ id: 'import', label: 'Import' },
	{ id: 'standards', label: 'Standards' },
	{ id: 'subscribe', label: 'Subscribe' },
	{ id: 'review', label: 'Review' }
];

export const PHONE_COUNTRIES = [
	{ value: 'international', label: 'International', dial: '' },
	{ value: 'ca', label: 'Canada', dial: '+1' },
	{ value: 'mx', label: 'Mexico', dial: '+52' },
	{ value: 'us', label: 'United States', dial: '+1' }
] as const;

export type PhoneCountry = (typeof PHONE_COUNTRIES)[number]['value'];

export const PROPERTY_COUNTS = [
	{ value: '1-5', label: '1 to 5' },
	{ value: '6-20', label: '6 to 20' },
	{ value: '21-50', label: '21 to 50' },
	{ value: '51-100', label: '51 to 100' },
	{ value: '101-500', label: '101 to 500' },
	{ value: '500+', label: 'More than 500' }
] as const;

export const PMS_NONE = 'none';
export const PMS_OTHER = 'other';

export const PMS_CHOICES = [
	...PMS_PROVIDERS.map(({ id, name }) => ({ value: id, label: name })),
	{ value: PMS_OTHER, label: 'Other' },
	{ value: PMS_NONE, label: 'I do not use one' }
] as const;

export const BUSINESS_COUNTRIES = [
	{ value: 'US', label: 'United States' },
	{ value: 'CA', label: 'Canada' },
	{ value: 'MX', label: 'Mexico' }
] as const;

const MIN_PHONE_DIGITS = 7;
const MAX_PHONE_DIGITS = 15;
const FIELD_MAX = 120;
const UNSET = '';
const HAS_SCHEME = /^https?:[/][/]/i;
const NON_DIGITS = /\D/g;

export interface HostJoinForm {
	firstName: string;
	lastName: string;
	email: string;
	phoneCountry: PhoneCountry;
	phone: string;
	companyName: string;
	propertyCount: string;
	pms: string;
	website: string;
	line1: string;
	line2: string;
	city: string;
	region: string;
	postalCode: string;
	country: string;
}

export type HostJoinField = keyof HostJoinForm;
export type HostJoinErrors = Partial<Record<HostJoinField, string>>;

export function emptyHostJoinForm(): HostJoinForm {
	return {
		firstName: '',
		lastName: '',
		email: '',
		phoneCountry: 'us',
		phone: '',
		companyName: '',
		propertyCount: UNSET,
		pms: UNSET,
		website: '',
		line1: '',
		line2: '',
		city: '',
		region: '',
		postalCode: '',
		country: 'US'
	};
}

export function dialCodeFor(country: PhoneCountry): string {
	return PHONE_COUNTRIES.find(({ value }) => value === country)?.dial ?? '';
}

export function phoneDigits(raw: string): string {
	return raw.replace(NON_DIGITS, '');
}

export function fullPhoneNumber(country: PhoneCountry, raw: string): string {
	const trimmed = raw.trim();
	const digits = phoneDigits(trimmed);
	if (trimmed.startsWith('+')) return `+${digits}`;
	const dial = dialCodeFor(country);
	return dial ? `${dial}${digits}` : `+${digits}`;
}

export function normalizeWebsite(raw: string): string | null {
	const trimmed = raw.trim();
	if (!trimmed) return null;
	const candidate = HAS_SCHEME.test(trimmed) ? trimmed : `https:${'/'.repeat(2)}${trimmed}`;
	try {
		const { hostname, protocol } = new URL(candidate);
		const valid = (protocol === 'https:' || protocol === 'http:') && hostname.includes('.');
		return valid ? candidate : null;
	} catch {
		return null;
	}
}

const REQUIRED: readonly (readonly [HostJoinField, string])[] = [
	['firstName', 'Enter your first name.'],
	['lastName', 'Enter your last name.'],
	['companyName', 'Enter your company name.'],
	['propertyCount', 'Choose how many properties you manage.'],
	['pms', 'Choose your property system.'],
	['line1', 'Enter your street address.'],
	['city', 'Enter your city.'],
	['region', 'Enter your state.'],
	['postalCode', 'Enter your zip code.']
];

export function validateHostJoin(form: HostJoinForm): HostJoinErrors {
	const errors: HostJoinErrors = {};
	for (const [field, message] of REQUIRED) {
		if (!form[field].trim()) errors[field] = message;
	}
	if (!normalizeEmail(form.email)) errors.email = 'Enter an email like name@example.com.';
	const digits = phoneDigits(form.phone).length;
	if (digits < MIN_PHONE_DIGITS || digits > MAX_PHONE_DIGITS) {
		errors.phone = 'Enter a phone number with area code.';
	}
	if (form.website.trim() && !normalizeWebsite(form.website)) {
		errors.website = 'Enter a web address like example.com.';
	}
	for (const field of Object.keys(form) as HostJoinField[]) {
		if (form[field].length > FIELD_MAX) errors[field] = 'That is too long.';
	}
	return errors;
}

export function firstFieldWithError(errors: HostJoinErrors): HostJoinField | null {
	const order = Object.keys(emptyHostJoinForm()) as HostJoinField[];
	return order.find((field) => errors[field] !== undefined) ?? null;
}

export interface BusinessDetails {
	phone: string;
	companyName: string;
	propertyCount: string;
	pms: string;
	website: string;
	address: {
		line1: string;
		line2: string;
		city: string;
		region: string;
		postalCode: string;
		country: string;
	};
}

export function businessDetails(form: HostJoinForm): BusinessDetails {
	return {
		phone: fullPhoneNumber(form.phoneCountry, form.phone),
		companyName: form.companyName.trim(),
		propertyCount: form.propertyCount,
		pms: form.pms,
		website: normalizeWebsite(form.website) ?? '',
		address: {
			line1: form.line1.trim(),
			line2: form.line2.trim(),
			city: form.city.trim(),
			region: form.region.trim(),
			postalCode: form.postalCode.trim(),
			country: form.country
		}
	};
}

export function signUpParams(form: HostJoinForm) {
	return {
		emailAddress: normalizeEmail(form.email) ?? '',
		firstName: form.firstName.trim(),
		lastName: form.lastName.trim(),
		unsafeMetadata: { business: businessDetails(form) }
	};
}
