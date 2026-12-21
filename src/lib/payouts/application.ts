export const COMPANY_TYPES = [
	'Limited Liability (LLC)',
	'Partnership',
	'Corporation',
	'Association/State & Trust',
	'Tax Exempt Org'
] as const;

export const SOLE_PROPRIETOR = 'Sole Proprietor';

export const JOB_TITLES = [
	'Owner',
	'Partner',
	'President',
	'Vice President',
	'CEO',
	'Director',
	'Secretary',
	'Treasurer',
	'Controller',
	'Chairman'
] as const;

export const US_STATES = [
	'AL',
	'AK',
	'AZ',
	'AR',
	'CA',
	'CO',
	'CT',
	'DE',
	'DC',
	'FL',
	'GA',
	'HI',
	'ID',
	'IL',
	'IN',
	'IA',
	'KS',
	'KY',
	'LA',
	'ME',
	'MD',
	'MA',
	'MI',
	'MN',
	'MS',
	'MO',
	'MT',
	'NE',
	'NV',
	'NH',
	'NJ',
	'NM',
	'NY',
	'NC',
	'ND',
	'OH',
	'OK',
	'OR',
	'PA',
	'RI',
	'SC',
	'SD',
	'TN',
	'TX',
	'UT',
	'VT',
	'VA',
	'WA',
	'WV',
	'WI',
	'WY'
] as const;

export const MAX_OTHER_OWNERS = 3;

export interface Address {
	address: string;
	city: string;
	state: string;
	zip: string;
}

export interface Owner {
	firstName: string;
	middleInitial: string;
	lastName: string;
	email: string;
	phone: string;
	jobTitle: string;
	ownership: string;
	birthDate: string;
	ssn: string;
	home: Address;
}

export interface PayoutForm {
	asCompany: boolean;
	companyType: string;
	legalName: string;
	tradingName: string;
	ein: string;
	businessPhone: string;
	startedOn: string;
	businessAddress: Address;
	sameAddress: boolean;
	owner: Owner;
	others: Owner[];
	bankName: string;
	accountHolder: string;
	routingNumber: string;
	accountNumber: string;
	accountNumberAgain: string;
	website: string;
	monthly: string;
	typical: string;
	largest: string;
	amexMonthly: string;
}

export interface OnFile {
	tin?: string;
	routingNumber?: string;
	accountNumber?: string;
	ssn: (string | undefined)[];
}

export type Step = 'you' | 'business' | 'bank' | 'bookings';

export const STEPS: readonly Step[] = ['you', 'business', 'bank', 'bookings'];

export function blankAddress(): Address {
	return { address: '', city: '', state: '', zip: '' };
}

export function blankOwner(): Owner {
	return {
		firstName: '',
		middleInitial: '',
		lastName: '',
		email: '',
		phone: '',
		jobTitle: '',
		ownership: '',
		birthDate: '',
		ssn: '',
		home: blankAddress()
	};
}

export function blankForm(): PayoutForm {
	return {
		asCompany: false,
		companyType: '',
		legalName: '',
		tradingName: '',
		ein: '',
		businessPhone: '',
		startedOn: '',
		businessAddress: blankAddress(),
		sameAddress: true,
		owner: blankOwner(),
		others: [],
		bankName: '',
		accountHolder: '',
		routingNumber: '',
		accountNumber: '',
		accountNumberAgain: '',
		website: '',
		monthly: '',
		typical: '',
		largest: '',
		amexMonthly: ''
	};
}

function record(value: unknown): Record<string, unknown> {
	return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function text(value: unknown, key: string): string {
	const found = record(value)[key];
	if (typeof found === 'string') return found;
	if (typeof found === 'number') return String(found);
	return '';
}

export function digitsOnly(value: string): string {
	return value.replace(/\D/g, '');
}

export function phoneDigits(value: string): string {
	const digits = digitsOnly(value);
	return digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
}

export function toTalusDate(isoDate: string): string {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
	return match ? `${match[2]}/${match[3]}/${match[1]}` : '';
}

export function fromTalusDate(talusDate: string): string {
	const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(talusDate);
	return match ? `${match[3]}-${match[1]}-${match[2]}` : '';
}

function amount(value: string): string {
	const cleaned = value.replace(/[$,\s]/g, '');
	return /^\d+(\.\d{1,2})?$/.test(cleaned) ? cleaned : '';
}

function readAddress(value: unknown): Address {
	return {
		address: text(value, 'address'),
		city: text(value, 'city'),
		state: text(value, 'state'),
		zip: text(value, 'zip')
	};
}

function readOwner(value: unknown): Owner {
	return {
		firstName: text(value, 'first_name'),
		middleInitial: text(value, 'middle_name'),
		lastName: text(value, 'last_name'),
		email: text(value, 'email'),
		phone: text(value, 'contact_phone'),
		jobTitle: text(value, 'job_title'),
		ownership: text(value, 'ownership_percentage'),
		birthDate: fromTalusDate(text(value, 'date_of_birth')),
		ssn: '',
		home: readAddress(record(value).home_address)
	};
}

function sameAddress(left: Address, right: Address): boolean {
	return (
		left.address === right.address &&
		left.city === right.city &&
		left.state === right.state &&
		left.zip === right.zip
	);
}

export function readForm(raw: unknown): PayoutForm {
	const form = blankForm();
	const businessType = text(raw, 'business_type');
	const bank = record(raw).bank_account;
	const sales = record(raw).current_sales;
	const contact = record(raw).main_contact_person;
	form.owner = readOwner(record(raw).owner_one);
	if (!form.owner.email) form.owner.email = text(contact, 'email');
	form.others = (['owner_two', 'owner_three', 'owner_four'] as const)
		.map((slot) => record(raw)[slot])
		.filter((owner) => text(owner, 'first_name') !== '')
		.map(readOwner);
	form.asCompany = businessType !== '' && businessType !== SOLE_PROPRIETOR;
	form.companyType = form.asCompany ? businessType : '';
	form.legalName = form.asCompany ? text(raw, 'legal_business_name') : '';
	form.tradingName = text(raw, 'doing_business_as');
	form.businessPhone = form.asCompany ? text(raw, 'legal_phone') : '';
	form.startedOn = fromTalusDate(text(raw, 'business_established_date'));
	form.businessAddress = readAddress(record(raw).legal_business_address);
	form.sameAddress =
		!form.asCompany ||
		form.businessAddress.address === '' ||
		sameAddress(form.businessAddress, form.owner.home);
	form.bankName = text(bank, 'bank_name');
	form.accountHolder = text(bank, 'account_holder_name');
	form.website = text(record(raw).main_product, 'website');
	form.monthly = text(sales, 'average_monthly_in_credit_card');
	form.typical = text(sales, 'average_ticket_value');
	form.largest = text(sales, 'highest_amount_to_date');
	form.amexMonthly = text(sales, 'average_amex_monthly_sales');
	return form;
}

export function readOnFile(raw: unknown): OnFile {
	const ssn = record(raw).ssn;
	return {
		tin: text(raw, 'tin') || undefined,
		routingNumber: text(raw, 'routing_number') || undefined,
		accountNumber: text(raw, 'account_number') || undefined,
		ssn: Array.isArray(ssn)
			? ssn.map((entry) => (typeof entry === 'string' ? entry : undefined))
			: []
	};
}

export function fullName(owner: Owner): string {
	return [owner.firstName, owner.middleInitial, owner.lastName]
		.map((part) => part.trim())
		.filter(Boolean)
		.join(' ');
}

function wireAddress(address: Address): Record<string, string> {
	return {
		address: address.address.trim(),
		city: address.city.trim(),
		state: address.state.trim().toUpperCase(),
		zip: digitsOnly(address.zip)
	};
}

function wireOwner(owner: Owner, ownership: string, jobTitle: string): Record<string, unknown> {
	return {
		first_name: owner.firstName.trim(),
		middle_name: owner.middleInitial.trim().toUpperCase().slice(0, 1),
		last_name: owner.lastName.trim(),
		email: owner.email.trim(),
		contact_phone: phoneDigits(owner.phone),
		job_title: jobTitle,
		ownership_percentage: digitsOnly(ownership),
		date_of_birth: toTalusDate(owner.birthDate),
		ssn: digitsOnly(owner.ssn),
		home_address: wireAddress(owner.home)
	};
}

export function toWire(form: PayoutForm): Record<string, unknown> {
	const owner = form.owner;
	const company = form.asCompany;
	const legalName = company ? form.legalName.trim() : fullName(owner);
	const typical = amount(form.typical);
	const wire: Record<string, unknown> = {
		legal_business_name: legalName,
		doing_business_as: form.tradingName.trim(),
		legal_phone: phoneDigits(company && form.businessPhone ? form.businessPhone : owner.phone),
		business_type: company ? form.companyType : SOLE_PROPRIETOR,
		tin: digitsOnly(company ? form.ein : owner.ssn),
		tin_type: company ? 'EIN' : 'SSN',
		business_established_date: toTalusDate(form.startedOn),
		legal_business_address: wireAddress(
			company && !form.sameAddress ? form.businessAddress : owner.home
		),
		bank_account: {
			bank_name: form.bankName.trim(),
			account_holder_name: form.accountHolder.trim() || legalName,
			routing_number: digitsOnly(form.routingNumber),
			account_number: digitsOnly(form.accountNumber),
			account_number_confirm: digitsOnly(form.accountNumberAgain)
		},
		owner_one: wireOwner(
			owner,
			company ? owner.ownership : '100',
			company ? owner.jobTitle : 'Owner'
		),
		main_contact_person: { name: fullName(owner), email: owner.email.trim() },
		main_product: { website: form.website.trim() },
		current_sales: {
			average_monthly_in_credit_card: amount(form.monthly),
			average_ticket_value: typical,
			highest_amount_to_date: amount(form.largest),
			average_amex_monthly_sales: amount(form.amexMonthly),
			average_amex_ticket_value: form.amexMonthly.trim() ? typical : ''
		}
	};
	if (company) {
		const slots = ['owner_two', 'owner_three', 'owner_four'] as const;
		slots.forEach((slot, index) => {
			const other = form.others[index];
			if (other) wire[slot] = wireOwner(other, other.ownership, other.jobTitle);
		});
	}
	return wire;
}

function addressMissing(address: Address, label: string): string[] {
	const missing: string[] = [];
	if (!address.address.trim()) missing.push(`${label} street`);
	if (!address.city.trim()) missing.push(`${label} city`);
	if (!address.state.trim()) missing.push(`${label} state`);
	if (!/^\d{5}$/.test(digitsOnly(address.zip))) missing.push(`${label} ZIP code`);
	return missing;
}

function ownerMissing(owner: Owner, ssnOnFile: boolean, label: string): string[] {
	const missing: string[] = [];
	if (!owner.firstName.trim()) missing.push(`${label} first name`);
	if (!owner.lastName.trim()) missing.push(`${label} last name`);
	if (!owner.email.includes('@')) missing.push(`${label} email`);
	if (phoneDigits(owner.phone).length !== 10) missing.push(`${label} phone number`);
	if (!toTalusDate(owner.birthDate)) missing.push(`${label} date of birth`);
	const ssn = digitsOnly(owner.ssn);
	if (ssn.length !== 9 && !(ssn === '' && ssnOnFile))
		missing.push(`${label} Social Security number`);
	return [...missing, ...addressMissing(owner.home, `${label} home`)];
}

function percent(value: string): number {
	const parsed = Number(digitsOnly(value));
	return digitsOnly(value) === '' ? Number.NaN : parsed;
}

export function missingFor(step: Step, form: PayoutForm, onFile: OnFile): string[] {
	switch (step) {
		case 'you':
			return ownerMissing(form.owner, !!onFile.ssn[0], 'Your');
		case 'business': {
			const missing: string[] = [];
			if (!toTalusDate(form.startedOn)) missing.push('Hosting start date');
			if (!form.asCompany) return missing;
			if (!form.companyType) missing.push('Business type');
			if (!form.legalName.trim()) missing.push('Legal business name');
			const ein = digitsOnly(form.ein);
			if (ein.length !== 9 && !(ein === '' && onFile.tin)) missing.push('EIN');
			if (!form.owner.jobTitle) missing.push('Your role');
			const share = percent(form.owner.ownership);
			if (!(share >= 0 && share <= 100)) missing.push('Your ownership');
			if (!form.sameAddress) missing.push(...addressMissing(form.businessAddress, 'Business'));
			form.others.forEach((other, index) => {
				const label = `Owner ${index + 2}`;
				missing.push(...ownerMissing(other, !!onFile.ssn[index + 1], label));
				if (!other.jobTitle) missing.push(`${label} role`);
				const theirs = percent(other.ownership);
				if (!(theirs >= 0 && theirs <= 100)) missing.push(`${label} ownership`);
			});
			const total =
				percent(form.owner.ownership) +
				form.others.reduce((sum, other) => sum + (percent(other.ownership) || 0), 0);
			if (total > 100) missing.push('Ownership adds up to more than 100%');
			return missing;
		}
		case 'bank': {
			const missing: string[] = [];
			if (!form.bankName.trim()) missing.push('Bank name');
			const routing = digitsOnly(form.routingNumber);
			if (routing.length !== 9 && !(routing === '' && onFile.routingNumber)) {
				missing.push('Routing number');
			}
			const account = digitsOnly(form.accountNumber);
			const kept = account === '' && !!onFile.accountNumber;
			if (!kept && !/^\d{4,17}$/.test(account)) missing.push('Account number');
			if (account !== digitsOnly(form.accountNumberAgain)) missing.push('Matching account numbers');
			return missing;
		}
		case 'bookings': {
			const missing: string[] = [];
			if (!/^https:\/\/\S+\.\S+/.test(form.website.trim())) missing.push('Website');
			if (!amount(form.monthly)) missing.push('Monthly bookings');
			if (!amount(form.typical)) missing.push('Typical booking');
			if (!amount(form.largest)) missing.push('Largest booking');
			if (!amount(form.amexMonthly)) missing.push('American Express bookings');
			return missing;
		}
	}
}
