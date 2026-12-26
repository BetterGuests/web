import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCheckoutQuote } from '#lib/api/checkoutQuoteParsing.ts';
import {
	HOSPITABLE_API,
	contractQuote,
	devCheckoutQuote,
	devPropertyReply,
	readDevStay,
	type DevQuoteSetup
} from '#lib/server/hospitableDevQuote.ts';

const TOKEN = 'test-token-that-must-stay-secret';
const PLACE = 'c8c9f4d0-adf7-4562-8672-29f047a02b8b';
const BOOKING_URL = `https://booking.hospitable.com/book/site/1/quote-1`;
const BODY = {
	starts_on: '2027-07-02',
	ends_on: '2027-07-05',
	adults: 2,
	children: 0,
	infants: 0,
	pets: 0
};

const REAL_FINANCIALS = {
	taxes: [
		{ amount: 11262, formatted: '$112.62', label: 'State lodging tax', category: 'Taxes' },
		{ amount: 3072, formatted: '$30.72', label: 'County lodging tax', category: 'Taxes' },
		{ amount: 4096, formatted: '$40.96', label: 'State sales tax', category: 'Taxes' },
		{ amount: 512, formatted: '$5.12', label: 'County sales tax', category: 'Taxes' }
	],
	fees: [
		{ amount: 23000, formatted: '$230.00', label: 'Cleaning fee', category: 'Guest fees' },
		{ amount: 0, formatted: '$0.00', label: 'Service fee', category: 'Guest fees' }
	],
	discounts: [],
	totals: {
		sub_total: { amount: 79380, formatted: '$793.80', label: 'Sub Total', category: 'Subtotal' },
		total_fees: { amount: 23000, label: 'Total Fees', category: 'Guest total price' },
		total: { amount: 121322, formatted: '$1,213.22', label: 'Total Price', category: 'x' },
		total_without_taxes: { amount: 102380, label: 'Total without taxes', category: 'x' }
	}
};

const REAL_REPLY = {
	data: {
		quote_id: 'quote-1',
		booking_url: BOOKING_URL,
		currency: 'USD',
		financials: REAL_FINANCIALS
	}
};

const PROPERTIES = {
	data: [
		{ id: 'unlisted-place', name: 'Hidden', listed: false },
		{
			id: PLACE,
			name: 'Beach house',
			public_name: '3-Min Walk to Beach!',
			listed: true,
			currency: 'USD',
			capacity: { max: 6 },
			house_rules: { pets_allowed: true }
		},
		{ id: 'second-place', name: 'Second', listed: true }
	]
};

interface Call {
	readonly url: string;
	readonly init: RequestInit | undefined;
}

function fakeHospitable(quote: () => Response) {
	const calls: Call[] = [];
	const fetcher = (input: RequestInfo | URL, init?: RequestInit) => {
		const url = input instanceof Request ? input.url : String(input);
		calls.push({ url, init });
		if (url === `${HOSPITABLE_API}/properties?per_page=20`) {
			return Promise.resolve(Response.json(PROPERTIES));
		}
		return Promise.resolve(quote());
	};
	return { calls, fetcher: fetcher };
}

function setup(fetcher: typeof fetch, overrides: Partial<DevQuoteSetup> = {}): DevQuoteSetup {
	return { dev: true, token: TOKEN, fetch: fetcher, ...overrides };
}

function post(body: unknown): Request {
	return new Request('http://localhost/stay-preview/checkout-quote', {
		method: 'POST',
		body: JSON.stringify(body)
	});
}

const HERE = new URL('http://localhost/stay-preview/checkout-quote');

void test('the real Hospitable sample becomes the checkout contract', () => {
	const quote = contractQuote(REAL_REPLY, 3);
	assert.ok(quote);
	assert.deepEqual(quote.lines, [
		{ kind: 'stay', label: '3 nights', amount_cents: 79380 },
		{ kind: 'fee', label: 'Cleaning fee', amount_cents: 23000 },
		{ kind: 'tax', label: 'State lodging tax', amount_cents: 11262 },
		{ kind: 'tax', label: 'County lodging tax', amount_cents: 3072 },
		{ kind: 'tax', label: 'State sales tax', amount_cents: 4096 },
		{ kind: 'tax', label: 'County sales tax', amount_cents: 512 }
	]);
	assert.equal(quote.total_cents, 121322);
	assert.equal(quote.currency, 'USD');
	assert.equal(quote.booking_url, BOOKING_URL);
	const parsed = parseCheckoutQuote(JSON.parse(JSON.stringify(quote)));
	assert.equal(parsed.lines.filter((line) => line.kind === 'tax').length, 4);
	assert.equal(parsed.totalCents, 121322);
});

void test('totals sent as lists, discounts and a one-night stay translate too', () => {
	const quote = contractQuote(
		{
			data: {
				quote_id: 42,
				booking_url: BOOKING_URL,
				financials: {
					...REAL_FINANCIALS,
					discounts: [{ amount: 4000, label: 'Weekly discount' }],
					totals: {
						sub_total: [{ amount: 79380 }],
						total: [{ amount: 117322 }]
					}
				}
			}
		},
		1,
		'usd'
	);
	assert.ok(quote);
	assert.equal(quote.quote_id, '42');
	assert.equal(quote.currency, 'USD');
	assert.equal(quote.total_cents, 117322);
	assert.equal(quote.lines[0]?.label, '1 night');
	assert.deepEqual(
		quote.lines.find((line) => line.kind === 'discount'),
		{ kind: 'discount', label: 'Weekly discount', amount_cents: -4000 }
	);
});

void test('a reply with an outside checkout link or no total is refused', () => {
	const outside = {
		data: { ...REAL_REPLY.data, booking_url: 'https://hospitable.com.evil.com/b' }
	};
	assert.equal(contractQuote(outside, 3), null);
	const noTotal = {
		data: { ...REAL_REPLY.data, financials: { ...REAL_FINANCIALS, totals: {} } }
	};
	assert.equal(contractQuote(noTotal, 3), null);
});

void test('the route is hidden unless running locally with a token', async () => {
	const { calls, fetcher } = fakeHospitable(() => Response.json(REAL_REPLY));
	for (const off of [{ dev: false }, { token: '' }, { token: '   ' }]) {
		const quote = await devCheckoutQuote(post(BODY), HERE, setup(fetcher, off));
		assert.equal(quote.status, 404);
		const place = await devPropertyReply(HERE, setup(fetcher, off));
		assert.equal(place.status, 404);
	}
	assert.equal(calls.length, 0);
});

void test('a quote picks the first listed place and sends no guest details', async () => {
	const { calls, fetcher } = fakeHospitable(() => Response.json(REAL_REPLY));
	const response = await devCheckoutQuote(post({ ...BODY, reserve: true }), HERE, setup(fetcher));
	assert.equal(response.status, 200);
	const text = await response.text();
	assert.equal(text.includes(TOKEN), false);
	const parsed = parseCheckoutQuote(JSON.parse(text));
	assert.equal(parsed.totalCents, 121322);
	assert.equal(parsed.bookingUrl, BOOKING_URL);

	const quoteCall = calls[1];
	assert.ok(quoteCall);
	assert.equal(quoteCall.url, `${HOSPITABLE_API}/properties/${PLACE}/quote`);
	assert.equal(quoteCall.init?.method, 'POST');
	const { body, headers } = quoteCall.init;
	assert.ok(typeof body === 'string');
	const sent = JSON.parse(body) as Record<string, unknown>;
	assert.deepEqual(sent, {
		checkin_date: '2027-07-02',
		checkout_date: '2027-07-05',
		guests: { adults: 2, children: 0, infants: 0, pets: 0 }
	});
	assert.equal('guest_details' in sent, false);
	const auth = new Headers(headers).get('authorization');
	assert.equal(auth, `Bearer ${TOKEN}`);
});

void test('a chosen place is used only when it is listed', async () => {
	const { calls, fetcher } = fakeHospitable(() => Response.json(REAL_REPLY));
	const chosen = new URL(`${HERE.href}?property=second-place`);
	assert.equal((await devCheckoutQuote(post(BODY), chosen, setup(fetcher))).status, 200);
	assert.equal(calls[1]?.url, `${HOSPITABLE_API}/properties/second-place/quote`);
	const hidden = new URL(`${HERE.href}?property=unlisted-place`);
	assert.equal((await devCheckoutQuote(post(BODY), hidden, setup(fetcher))).status, 422);
});

void test('the place reply names the place and never carries the token', async () => {
	const { fetcher } = fakeHospitable(() => Response.json(REAL_REPLY));
	const response = await devPropertyReply(HERE, setup(fetcher));
	const text = await response.text();
	assert.equal(text.includes(TOKEN), false);
	assert.deepEqual(JSON.parse(text), {
		id: PLACE,
		name: '3-Min Walk to Beach!',
		max_guests: 6,
		pets_allowed: true
	});
});

void test('Hospitable refusals map to taken, fallback or a fixed failure', async () => {
	const cases: [Response, number][] = [
		[Response.json({ errors: { checkin_date: ['not available'] } }, { status: 400 }), 409],
		[Response.json({ reason_phrase: 'Dates are already booked' }, { status: 422 }), 409],
		[Response.json({ message: 'conflict' }, { status: 409 }), 409],
		[
			Response.json(
				{
					status_code: 400,
					reason_phrase: 'The guest details.email must be a valid email address.',
					errors: { 'guest_details.email': ['must be valid'] }
				},
				{ status: 400 }
			),
			422
		],
		[Response.json({ message: 'Direct is not active' }, { status: 403 }), 422],
		[Response.json({ message: 'slow down' }, { status: 429 }), 502],
		[new Response('oops', { status: 500 }), 502]
	];
	for (const [refusal, status] of cases) {
		const { fetcher } = fakeHospitable(() => refusal);
		const response = await devCheckoutQuote(post(BODY), HERE, setup(fetcher));
		assert.equal(response.status, status);
		const text = await response.text();
		assert.equal(text.includes(TOKEN), false);
		if (status === 502) {
			assert.deepEqual(JSON.parse(text), { error: 'we could not get the price, try again' });
		}
	}
});

void test('a broken network or unreadable reply is a fixed failure', async () => {
	const down = (() => Promise.reject(new Error(TOKEN))) as typeof fetch;
	const offline = await devCheckoutQuote(post(BODY), HERE, setup(down));
	assert.equal(offline.status, 502);
	assert.equal((await offline.text()).includes(TOKEN), false);

	const { fetcher } = fakeHospitable(() => new Response('not json'));
	assert.equal((await devCheckoutQuote(post(BODY), HERE, setup(fetcher))).status, 502);
});

void test('only the contract body is accepted', () => {
	assert.ok(readDevStay(BODY));
	assert.ok(readDevStay({ ...BODY, reserve: true }));
	const refused = [
		null,
		{ ...BODY, guest_details: { email: 'a@b.c' } },
		{ ...BODY, reserve: 'yes' },
		{ ...BODY, starts_on: '2027-07-05' },
		{ ...BODY, ends_on: '2027-02-30' },
		{ ...BODY, starts_on: '07/02/2027' },
		{ ...BODY, adults: 0 },
		{ ...BODY, children: -1 },
		{ ...BODY, pets: 1.5 }
	];
	for (const body of refused) assert.equal(readDevStay(body), null, JSON.stringify(body));
});

void test('a bad body is refused before Hospitable is called', async () => {
	const { calls, fetcher } = fakeHospitable(() => Response.json(REAL_REPLY));
	const response = await devCheckoutQuote(post({ ...BODY, adults: 0 }), HERE, setup(fetcher));
	assert.equal(response.status, 400);
	assert.equal(calls.length, 0);
});
