export const LISTING_TYPES = [
	{ value: 'entire_place', label: 'Entire place' },
	{ value: 'private_room', label: 'Private room' },
	{ value: 'shared_room', label: 'Shared room' }
] as const;

export const PROPERTY_TYPES = [
	{ value: 'house', label: 'House' },
	{ value: 'apartment', label: 'Apartment' },
	{ value: 'condo', label: 'Condo' },
	{ value: 'townhouse', label: 'Townhouse' },
	{ value: 'villa', label: 'Villa' },
	{ value: 'cabin', label: 'Cabin' },
	{ value: 'cottage', label: 'Cottage' },
	{ value: 'unique', label: 'Unique stay' }
] as const;

export interface ListingForm {
	type: string;
	propertyType: string;
	line1: string;
	line2: string;
	city: string;
	region: string;
	postalCode: string;
	countryCode: string;
	latitude: string;
	longitude: string;
	maxGuests: string;
	bedrooms: string;
	beds: string;
	bathrooms: string;
	minimumAge: string;
	title: string;
	description: string;
}

export type ListingFormErrors = Partial<Record<keyof ListingForm, string>>;

export interface ListingStep {
	id: 'pms' | 'place' | 'access' | 'address' | 'space' | 'story';
	heading: string;
	lede: string;
	fields: readonly (keyof ListingForm)[];
}

export const LISTING_STEPS: readonly [ListingStep, ...ListingStep[]] = [
	{
		id: 'pms',
		heading: 'Have a property system?',
		lede: 'Bring your places across instead of typing them.',
		fields: []
	},
	{
		id: 'place',
		heading: 'What are you listing?',
		lede: 'This saves a private draft. To publish, you verify your ID.',
		fields: ['propertyType']
	},
	{
		id: 'access',
		heading: 'How much space do guests get?',
		lede: 'Pick the one that matches the stay.',
		fields: ['type']
	},
	{
		id: 'address',
		heading: 'Where is it?',
		lede: 'Search, use your location, or tap the map. Guests only see an approximate spot.',
		fields: [
			'line1',
			'line2',
			'city',
			'region',
			'postalCode',
			'countryCode',
			'latitude',
			'longitude'
		]
	},
	{
		id: 'space',
		heading: 'Rooms and guests',
		lede: 'Set what fits comfortably and who can book.',
		fields: ['maxGuests', 'bedrooms', 'beds', 'bathrooms', 'minimumAge']
	},
	{
		id: 'story',
		heading: 'Describe your place',
		lede: 'A clear title and a few honest sentences work best.',
		fields: ['title', 'description']
	}
];

export const PIN_MISSING = 'Search your address or tap the map to place the pin.';

export interface CreateListingBody {
	title: string;
	description: string;
	address: {
		line1: string;
		line2: string;
		city: string;
		region: string;
		postal_code: string;
		country_code: string;
		latitude: number;
		longitude: number;
	};
	type: string;
	property_type: string;
	max_guests: number;
	minimum_age_to_book: number;
	bedrooms: number;
	beds: number;
	bathrooms: number;
}

export type ListingFormResult =
	{ ok: true; body: CreateListingBody } | { ok: false; errors: ListingFormErrors };

export function emptyListingForm(): ListingForm {
	return {
		type: 'entire_place',
		propertyType: 'house',
		line1: '',
		line2: '',
		city: '',
		region: '',
		postalCode: '',
		countryCode: 'US',
		latitude: '',
		longitude: '',
		maxGuests: '2',
		bedrooms: '1',
		beds: '1',
		bathrooms: '1',
		minimumAge: '18',
		title: '',
		description: ''
	};
}

export function restoreListingForm(stored: string | null): ListingForm {
	const form = emptyListingForm();
	let parsed: unknown;
	try {
		parsed = JSON.parse(stored ?? 'null');
	} catch {
		return form;
	}
	if (typeof parsed !== 'object' || parsed === null) return form;
	const saved = parsed as Record<string, unknown>;
	for (const key of Object.keys(form) as (keyof ListingForm)[]) {
		const value = saved[key];
		if (typeof value === 'string') form[key] = value;
	}
	return form;
}

const byteLength = (value: string) => new TextEncoder().encode(value).length;

const isOneOf = (options: readonly { value: string }[], value: string) =>
	options.some((option) => option.value === value);

function numberFrom(value: string): number {
	return value.trim() === '' ? Number.NaN : Number(value);
}

export function validateListingForm(form: ListingForm): ListingFormResult {
	const errors: ListingFormErrors = {};

	function text(key: keyof ListingForm, min: number, max: number, message: string): string {
		const value = form[key].trim();
		const size = byteLength(value);
		if (size < min || size > max) errors[key] = message;
		return value;
	}

	function amount(
		key: keyof ListingForm,
		min: number,
		max: number,
		message: string,
		step?: number
	): number {
		const value = numberFrom(form[key]);
		const onStep = step === undefined || Number.isInteger(value / step);
		if (!(value >= min && value <= max && onStep)) errors[key] = message;
		return value;
	}

	if (!isOneOf(LISTING_TYPES, form.type)) errors.type = 'Choose what guests get.';
	if (!isOneOf(PROPERTY_TYPES, form.propertyType)) errors.propertyType = 'Choose a property type.';

	const countryCode = form.countryCode.trim().toUpperCase();
	if (!/^[A-Z]{2}$/.test(countryCode)) errors.countryCode = 'Use two letters, like US.';

	const body: CreateListingBody = {
		title: text('title', 4, 120, 'Write a title of 4 to 120 characters.'),
		description: text('description', 20, 5000, 'Write 20 to 5000 characters.'),
		address: {
			line1: text('line1', 1, 300, 'Enter the street address.'),
			line2: text('line2', 0, 300, 'That line is too long.'),
			city: text('city', 1, 120, 'Enter the city.'),
			region: text('region', 0, 120, 'That is too long.'),
			postal_code: text('postalCode', 0, 32, 'That is too long.'),
			country_code: countryCode,
			latitude: amount('latitude', -90, 90, PIN_MISSING),
			longitude: amount('longitude', -180, 180, PIN_MISSING)
		},
		type: form.type,
		property_type: form.propertyType,
		max_guests: amount('maxGuests', 1, 50, 'Enter 1 to 50 guests.', 1),
		minimum_age_to_book: amount('minimumAge', 18, 99, 'Enter an age from 18 to 99.', 1),
		bedrooms: amount('bedrooms', 0, 50, 'Enter 0 to 50 bedrooms.', 1),
		beds: amount('beds', 1, 100, 'Enter 1 to 100 beds.', 1),
		bathrooms: amount('bathrooms', 0.5, 50, 'Enter 0.5 to 50, in halves.', 0.5)
	};

	return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, body };
}

export function stepErrors(form: ListingForm, step: ListingStep): ListingFormErrors {
	const result = validateListingForm(form);
	if (result.ok) return {};
	return Object.fromEntries(
		step.fields.flatMap((field) => {
			const message = result.errors[field];
			return message ? [[field, message]] : [];
		})
	);
}

export function firstStepWithErrors(errors: ListingFormErrors): number {
	return LISTING_STEPS.findIndex((step) => step.fields.some((field) => errors[field]));
}
