import { isRecord, readArray, readField, readString } from '#lib/api/json.ts';
import {
	isHospitableCheckoutUrl,
	type CheckoutGuests,
	type CheckoutLineKind
} from '#lib/api/checkoutQuoteParsing.ts';

export interface DevQuoteSetup {
	readonly dev: boolean;
	readonly token: string;
	readonly fetch: typeof fetch;
}

export interface DevProperty {
	readonly id: string;
	readonly name: string;
	readonly currency: string;
	readonly maxGuests: number;
	readonly petsAllowed: boolean;
}

interface DevStay {
	readonly startsOn: string;
	readonly endsOn: string;
	readonly guests: CheckoutGuests;
}

interface ContractLine {
	readonly kind: CheckoutLineKind;
	readonly label: string;
	readonly amount_cents: number;
}

export interface ContractQuote {
	readonly quote_id: string;
	readonly booking_url: string;
	readonly currency: string;
	readonly lines: readonly ContractLine[];
	readonly total_cents: number;
}

type Picked = { readonly property: DevProperty } | { readonly response: Response };

export const HOSPITABLE_API = 'https://public.api.hospitable.com/v2';
export const PROVIDER_FAILED = 'we could not get the price, try again';

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;
const MAX_GUESTS = 50;
const DEFAULT_MAX_GUESTS = 16;
const BODY_KEYS = new Set([
	'starts_on',
	'ends_on',
	'adults',
	'children',
	'infants',
	'pets',
	'reserve'
]);
const AVAILABILITY_WORDS = ['availab', 'booked', 'blocked', 'overlap'];
const DATE_FIELDS = ['checkin', 'checkout'];
const NO_STORE = { 'cache-control': 'no-store' };

function reply(body: unknown, status = 200): Response {
	return Response.json(body, { status, headers: NO_STORE });
}

function refusal(status: number, error: string, code = ''): Response {
	return reply(code ? { error, code } : { error }, status);
}

function notFound(): Response {
	return refusal(404, 'not found');
}

function enabled({ dev, token }: DevQuoteSetup): boolean {
	return dev && token.trim().length > 0;
}

function headers(token: string): Record<string, string> {
	return { Accept: 'application/json', Authorization: `Bearer ${token.trim()}` };
}

async function readJson(response: Response): Promise<unknown> {
	try {
		return JSON.parse(await response.text()) as unknown;
	} catch {
		return null;
	}
}

function cents(value: unknown): number | null {
	const number = typeof value === 'string' && value.trim() ? Number(value) : value;
	return typeof number === 'number' && Number.isFinite(number) ? Math.round(number) : null;
}

function textId(id: unknown): string {
	return typeof id === 'number' ? String(id) : typeof id === 'string' ? id.trim() : '';
}

function idOf(raw: unknown): string {
	return textId(readField(raw, 'id'));
}

function devProperty(raw: unknown): DevProperty {
	const max = cents(readField(readField(raw, 'capacity'), 'max'));
	return {
		id: idOf(raw),
		name: readString(raw, 'public_name').trim() || readString(raw, 'name').trim() || 'Untitled',
		currency: readString(raw, 'currency').trim().toUpperCase(),
		maxGuests: max && max > 0 ? max : DEFAULT_MAX_GUESTS,
		petsAllowed: readField(readField(raw, 'house_rules'), 'pets_allowed') === true
	};
}

async function pickProperty(url: URL, setup: DevQuoteSetup): Promise<Picked> {
	let response: Response;
	try {
		response = await setup.fetch(`${HOSPITABLE_API}/properties?per_page=20`, {
			headers: headers(setup.token)
		});
	} catch {
		return { response: refusal(502, PROVIDER_FAILED) };
	}
	if (!response.ok) return { response: refusal(502, PROVIDER_FAILED) };
	const listed = readArray(await readJson(response), 'data').filter(
		(raw) => readField(raw, 'listed') === true && idOf(raw)
	);
	const wanted = url.searchParams.get('property');
	const found = wanted ? listed.find((raw) => idOf(raw) === wanted) : listed[0];
	if (!found) return { response: refusal(422, 'this place cannot take direct bookings right now') };
	return { property: devProperty(found) };
}

function wholeNumber(value: unknown, min: number): number | null {
	return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= MAX_GUESTS
		? value
		: null;
}

function dayNumber(day: string): number | null {
	if (!ISO_DAY.test(day)) return null;
	const time = Date.parse(`${day}T00:00:00Z`);
	if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== day) return null;
	return time / MS_PER_DAY;
}

export function readDevStay(raw: unknown): DevStay | null {
	if (!isRecord(raw) || Object.keys(raw).some((key) => !BODY_KEYS.has(key))) return null;
	if (raw.reserve !== undefined && typeof raw.reserve !== 'boolean') return null;
	const startsOn = readString(raw, 'starts_on');
	const endsOn = readString(raw, 'ends_on');
	const first = dayNumber(startsOn);
	const last = dayNumber(endsOn);
	const adults = wholeNumber(raw.adults, 1);
	const children = wholeNumber(raw.children ?? 0, 0);
	const infants = wholeNumber(raw.infants ?? 0, 0);
	const pets = wholeNumber(raw.pets ?? 0, 0);
	if (first === null || last === null || last <= first) return null;
	if (adults === null || children === null || infants === null || pets === null) return null;
	return { startsOn, endsOn, guests: { adults, children, infants, pets } };
}

function nightsBetween({ startsOn, endsOn }: DevStay): number {
	return (dayNumber(endsOn) ?? 0) - (dayNumber(startsOn) ?? 0);
}

function single(value: unknown): unknown {
	return Array.isArray(value) ? (value as unknown[])[0] : value;
}

function charges(
	financials: unknown,
	key: string,
	kind: CheckoutLineKind,
	fallbackLabel: string
): ContractLine[] {
	return readArray(financials, key).flatMap((raw) => {
		const amount = cents(readField(raw, 'amount'));
		if (amount === null) return [];
		const label = readString(raw, 'label').trim() || fallbackLabel;
		return [{ kind, label, amount_cents: kind === 'discount' ? -Math.abs(amount) : amount }];
	});
}

export function contractQuote(
	raw: unknown,
	nights: number,
	fallbackCurrency = ''
): ContractQuote | null {
	const data = readField(raw, 'data') ?? raw;
	const quoteId = textId(readField(data, 'quote_id'));
	const bookingUrl = readString(data, 'booking_url');
	const financials = readField(data, 'financials');
	const currency = (
		readString(data, 'currency').trim() ||
		readString(financials, 'currency').trim() ||
		fallbackCurrency
	).toUpperCase();
	const totals = readField(financials, 'totals');
	const stayCents = cents(readField(single(readField(totals, 'sub_total')), 'amount'));
	const totalCents = cents(readField(single(readField(totals, 'total')), 'amount'));
	if (!quoteId || !isHospitableCheckoutUrl(bookingUrl) || !/^[A-Z]{3}$/.test(currency)) {
		return null;
	}
	if (stayCents === null || totalCents === null || totalCents <= 0) return null;
	const lines: ContractLine[] = [
		{ kind: 'stay', label: `${nights} night${nights === 1 ? '' : 's'}`, amount_cents: stayCents },
		...charges(financials, 'fees', 'fee', 'Fee'),
		...charges(financials, 'discounts', 'discount', 'Discount'),
		...charges(financials, 'taxes', 'tax', 'Tax')
	];
	return {
		quote_id: quoteId,
		booking_url: bookingUrl,
		currency,
		lines: lines.filter((line) => line.amount_cents !== 0),
		total_cents: totalCents
	};
}

function aboutDates(body: unknown, text: string): boolean {
	const errors = readField(body, 'errors');
	const fields = isRecord(errors) ? Object.keys(errors).map((key) => key.toLowerCase()) : [];
	const lower = text.toLowerCase();
	return (
		fields.some((field) => DATE_FIELDS.some((date) => field.startsWith(date))) ||
		AVAILABILITY_WORDS.some((word) => lower.includes(word))
	);
}

export async function hospitableRefusal(response: Response): Promise<Response> {
	const text = await response.text().catch(() => '');
	let body: unknown = null;
	try {
		body = JSON.parse(text) as unknown;
	} catch {
		body = null;
	}
	const { status } = response;
	if (status === 409 || (status >= 400 && status < 500 && aboutDates(body, text))) {
		return refusal(409, 'those dates were just booked', 'dates_unavailable');
	}
	if (status >= 400 && status < 500 && status !== 429) {
		return refusal(422, 'this place cannot take direct bookings right now');
	}
	return refusal(502, PROVIDER_FAILED);
}

export async function devPropertyReply(url: URL, setup: DevQuoteSetup): Promise<Response> {
	if (!enabled(setup)) return notFound();
	const picked = await pickProperty(url, setup);
	if ('response' in picked) return picked.response;
	const { id, name, maxGuests, petsAllowed } = picked.property;
	return reply({ id, name, max_guests: maxGuests, pets_allowed: petsAllowed });
}

export async function devCheckoutQuote(
	request: Request,
	url: URL,
	setup: DevQuoteSetup
): Promise<Response> {
	if (!enabled(setup)) return notFound();
	const stay = readDevStay(await request.json().catch(() => null));
	if (!stay) return refusal(400, 'pick your dates and guests again');
	const picked = await pickProperty(url, setup);
	if ('response' in picked) return picked.response;
	let response: Response;
	try {
		response = await setup.fetch(
			`${HOSPITABLE_API}/properties/${encodeURIComponent(picked.property.id)}/quote`,
			{
				method: 'POST',
				headers: { ...headers(setup.token), 'Content-Type': 'application/json' },
				body: JSON.stringify({
					checkin_date: stay.startsOn,
					checkout_date: stay.endsOn,
					guests: stay.guests
				})
			}
		);
	} catch {
		return refusal(502, PROVIDER_FAILED);
	}
	if (!response.ok) return hospitableRefusal(response);
	const quote = contractQuote(
		await readJson(response),
		nightsBetween(stay),
		picked.property.currency
	);
	return quote ? reply(quote) : refusal(502, PROVIDER_FAILED);
}
