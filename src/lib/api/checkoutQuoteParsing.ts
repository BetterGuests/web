import { isRecord, readArray, readField, readString } from '#lib/api/json.ts';

export type CheckoutLineKind = 'stay' | 'fee' | 'tax' | 'discount' | 'other';

export interface CheckoutLine {
	readonly kind: CheckoutLineKind;
	readonly label: string;
	readonly amountCents: number;
}

export interface CheckoutNight {
	readonly date: string;
	readonly amountCents: number;
}

export interface CheckoutQuote {
	readonly quoteId: string;
	readonly bookingUrl: string;
	readonly currency: string;
	readonly lines: readonly CheckoutLine[];
	readonly nights?: readonly CheckoutNight[];
	readonly totalCents: number;
	readonly estimate?: boolean;
	readonly pickDatesAgain?: boolean;
	readonly bookingEmail?: string;
}

export interface CheckoutStay {
	readonly startsOn: string;
	readonly endsOn: string;
}

export interface CheckoutGuests {
	readonly adults: number;
	readonly children: number;
	readonly infants: number;
	readonly pets: number;
}

export interface CheckoutQuoteOptions {
	readonly reserve: boolean;
	readonly signal?: AbortSignal;
}

export type CheckoutQuoteFetcher = (
	listingId: string,
	stay: CheckoutStay,
	guests: CheckoutGuests,
	options: CheckoutQuoteOptions
) => Promise<CheckoutQuote>;

export interface CheckoutQuoteBody {
	readonly starts_on: string;
	readonly ends_on: string;
	readonly adults: number;
	readonly children: number;
	readonly infants: number;
	readonly pets: number;
	readonly reserve?: true;
}

export interface CheckoutFailure {
	readonly status: number;
	readonly code: string;
	readonly message: string;
}

export interface FailedCheckout {
	readonly kind: 'failed';
	readonly title: string;
	readonly body: string;
	readonly canRetry: boolean;
	readonly needsSignIn: boolean;
	readonly needsBasics: boolean;
	readonly needsIdCheck: boolean;
}

export type CheckoutProblem = { readonly kind: 'taken' } | FailedCheckout;

export const INVALID_QUOTE = 'invalid_quote';
export const DATES_TAKEN = 'Those dates were just booked. Pick new dates.';

const HOSPITABLE_DOMAIN = '.hospitable.com';
const CURRENCY_CODE = /^[A-Z]{3}$/;
const KINDS: readonly CheckoutLineKind[] = ['stay', 'fee', 'tax', 'discount'];
const RETRYABLE = new Set([0, 408, 429, 500, 502, 503, 504]);

export class CheckoutQuoteInvalid extends Error {
	readonly status = 502;
	readonly code = INVALID_QUOTE;

	constructor() {
		super('the price came back incomplete');
		this.name = 'CheckoutQuoteInvalid';
	}
}

export function isHospitableCheckoutUrl(address: string): boolean {
	let url: URL;
	try {
		url = new URL(address);
	} catch {
		return false;
	}
	const host = url.hostname.toLowerCase();
	return (
		url.protocol === 'https:' &&
		url.username === '' &&
		url.password === '' &&
		url.port === '' &&
		host.endsWith(HOSPITABLE_DOMAIN) &&
		host.length > HOSPITABLE_DOMAIN.length
	);
}

function wholeCents(value: unknown): number {
	if (typeof value !== 'number' || !Number.isSafeInteger(value)) throw new CheckoutQuoteInvalid();
	return value;
}

function lineKind(value: unknown): CheckoutLineKind {
	return KINDS.find((kind) => kind === value) ?? 'other';
}

function parseLine(raw: unknown): CheckoutLine {
	const label = readString(raw, 'label').trim();
	if (!isRecord(raw) || !label) throw new CheckoutQuoteInvalid();
	return { kind: lineKind(raw.kind), label, amountCents: wholeCents(raw.amount_cents) };
}

export function parseCheckoutQuote(raw: unknown): CheckoutQuote {
	const quoteId = readString(raw, 'quote_id').trim();
	const bookingUrl = readString(raw, 'booking_url');
	const currency = readString(raw, 'currency').trim().toUpperCase();
	if (!quoteId || !isHospitableCheckoutUrl(bookingUrl) || !CURRENCY_CODE.test(currency)) {
		throw new CheckoutQuoteInvalid();
	}
	if (!Array.isArray(readField(raw, 'lines'))) throw new CheckoutQuoteInvalid();
	const totalCents = wholeCents(readField(raw, 'total_cents'));
	if (totalCents <= 0) throw new CheckoutQuoteInvalid();
	return {
		quoteId,
		bookingUrl: new URL(bookingUrl).href,
		currency,
		lines: readArray(raw, 'lines').map(parseLine),
		nights: readArray(raw, 'nights').map((night) => ({
			date: readString(night, 'date'),
			amountCents: wholeCents(readField(night, 'amount_cents'))
		})),
		totalCents,
		bookingEmail: readString(raw, 'booking_email')
	};
}

export function checkoutQuoteBody(
	stay: CheckoutStay,
	guests: CheckoutGuests,
	reserve: boolean
): CheckoutQuoteBody {
	const body = {
		starts_on: stay.startsOn,
		ends_on: stay.endsOn,
		adults: guests.adults,
		children: guests.children,
		infants: guests.infants,
		pets: guests.pets
	};
	return reserve ? { ...body, reserve: true } : body;
}

export function failureDetails(error: unknown): CheckoutFailure {
	const status = readField(error, 'status');
	return {
		status: typeof status === 'number' ? status : 0,
		code: readString(error, 'code'),
		message: readString(error, 'message')
	};
}

function sentence(text: string): string {
	const trimmed = text.trim().replace(/\.+$/, '');
	return trimmed ? `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}.` : '';
}

function failed(title: string, body: string, extra: Partial<FailedCheckout> = {}): FailedCheckout {
	return {
		kind: 'failed',
		title,
		body,
		canRetry: false,
		needsSignIn: false,
		needsBasics: false,
		needsIdCheck: false,
		...extra
	};
}

const DATE_RULES = new Set([
	'stay_too_long',
	'no_check_in',
	'no_check_out',
	'short_notice',
	'not_open_yet',
	'dates_closed',
	'dates_refused'
]);

function cannotBook(code: string, message: string): FailedCheckout {
	const reason = sentence(message);
	if (code === 'stay_too_short') return failed('That stay is too short.', reason);
	if (DATE_RULES.has(code)) return failed('Those dates don’t work.', reason);
	if (code === 'party_refused') return failed('Your group is too big.', reason);
	if (code === 'own_place') return failed('This is your own place.', reason);
	if (code === 'host_checkout_off') {
		return failed(
			'The host’s checkout is off.',
			'Their booking system is not taking bookings from us. Message the host.'
		);
	}
	if (code === 'listing_paused') {
		return failed('This place can’t be booked right now.', 'The host paused bookings.');
	}
	return failed('This place can’t be booked right now.', 'Try other dates, or message the host.');
}

export function checkoutProblem({ status, code, message }: CheckoutFailure): CheckoutProblem {
	if (status === 409) return { kind: 'taken' };
	if (status === 422) return cannotBook(code, message);
	if (status === 0) {
		return failed('No connection.', 'Check your connection and try again.', { canRetry: true });
	}
	if (status === 401) {
		return failed('Sign in to see the full price.', 'Sign in, then try again.', {
			needsSignIn: true
		});
	}
	if (status === 403 && code === 'steps_required') {
		return failed(
			'Finish your account to book.',
			'Verify your mobile number and accept the guest agreement.',
			{ needsBasics: true }
		);
	}
	if (status === 403 && code === 'verification_required') {
		return failed('Verify your ID to book.', 'A current ID check is required.', {
			needsIdCheck: true
		});
	}
	if (status === 403 && code === 'booking_refused') {
		return failed('We can’t take this booking.', 'Contact support if this is a mistake.');
	}
	return failed(
		'We could not get the price.',
		sentence(message) || 'Something went wrong. Try again.',
		{ canRetry: code !== INVALID_QUOTE && RETRYABLE.has(status) }
	);
}
