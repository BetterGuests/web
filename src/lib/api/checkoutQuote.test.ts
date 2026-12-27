import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	CheckoutQuoteInvalid,
	checkoutProblem,
	checkoutQuoteBody,
	failureDetails,
	isHospitableCheckoutUrl,
	parseCheckoutQuote
} from '#lib/api/checkoutQuoteParsing.ts';

const BOOKING_URL = 'https://booking.hospitable.com/book/site/123/quote-1';

function reply(overrides: Record<string, unknown> = {}) {
	return {
		quote_id: 'quote-1',
		booking_url: BOOKING_URL,
		currency: 'usd',
		lines: [
			{ kind: 'stay', label: '3 nights', amount_cents: 79380 },
			{ kind: 'fee', label: 'Cleaning fee', amount_cents: 23000 },
			{ kind: 'discount', label: 'Weekly discount', amount_cents: -4000 },
			{ kind: 'tax', label: 'State lodging tax', amount_cents: 11262 },
			{ kind: 'surprise', label: 'Resort credit', amount_cents: 500 }
		],
		total_cents: 121322,
		...overrides
	};
}

void test('a checkout quote keeps lines in order and tolerates unknown kinds', () => {
	const quote = parseCheckoutQuote(reply());
	assert.equal(quote.quoteId, 'quote-1');
	assert.equal(quote.bookingUrl, BOOKING_URL);
	assert.equal(quote.currency, 'USD');
	assert.equal(quote.totalCents, 121322);
	assert.equal(quote.bookingEmail, '');
	const kept = 'stay-abc@stays.example.org';
	assert.equal(parseCheckoutQuote(reply({ booking_email: kept })).bookingEmail, kept);
	assert.deepEqual(
		quote.lines.map((line) => [line.kind, line.amountCents]),
		[
			['stay', 79380],
			['fee', 23000],
			['discount', -4000],
			['tax', 11262],
			['other', 500]
		]
	);
});

void test('a checkout quote with missing or broken parts is refused', () => {
	const broken = [
		null,
		reply({ quote_id: '' }),
		reply({ booking_url: 'https://evilhospitable.com/book' }),
		reply({ currency: 'dollars' }),
		reply({ total_cents: '121322' }),
		reply({ total_cents: 0 }),
		reply({ total_cents: 12.5 }),
		reply({ lines: 'none' }),
		reply({ lines: [{ kind: 'fee', label: '', amount_cents: 100 }] }),
		reply({ lines: [{ kind: 'fee', label: 'Fee', amount_cents: 1.5 }] })
	];
	for (const raw of broken) {
		assert.throws(() => parseCheckoutQuote(raw), CheckoutQuoteInvalid);
	}
});

void test('only secure hospitable.com checkout links pass', () => {
	assert.equal(isHospitableCheckoutUrl(BOOKING_URL), true);
	assert.equal(isHospitableCheckoutUrl('https://BOOKING.Hospitable.com/book/x'), true);
	assert.equal(isHospitableCheckoutUrl('https://booking.hospitable.com:443/book/x'), true);
	const refused = [
		'http://booking.hospitable.com/book/x',
		'https://hospitable.com/book/x',
		'https://evilhospitable.com/book/x',
		'https://booking.evilhospitable.com/book/x',
		'https://hospitable.com.evil.com/book/x',
		'https://booking.hospitable.com.evil.com/book/x',
		'https://user:pass@booking.hospitable.com/book/x',
		'https://user@booking.hospitable.com/book/x',
		'https://booking.hospitable.com:8443/book/x',
		'https://evil.com\\@booking.hospitable.com/book/x',
		'https://evil.com#@booking.hospitable.com',
		'javascript:alert(1)//booking.hospitable.com',
		'//booking.hospitable.com/book/x',
		'not a url',
		''
	];
	for (const address of refused) {
		assert.equal(isHospitableCheckoutUrl(address), false, address);
	}
});

void test('the request body only says reserve when reserving', () => {
	const stay = { startsOn: '2027-07-02', endsOn: '2027-07-05' };
	const guests = { adults: 2, children: 0, infants: 0, pets: 0 };
	assert.deepEqual(checkoutQuoteBody(stay, guests, false), {
		starts_on: '2027-07-02',
		ends_on: '2027-07-05',
		adults: 2,
		children: 0,
		infants: 0,
		pets: 0
	});
	assert.equal(checkoutQuoteBody(stay, guests, true).reserve, true);
});

void test('taken dates and closed places never lead to our own checkout', () => {
	assert.deepEqual(checkoutProblem({ status: 409, code: '', message: 'x' }), { kind: 'taken' });
	const closed = checkoutProblem({ status: 422, code: '', message: 'x' });
	assert.equal(closed.kind === 'failed' && closed.title, 'This place can’t be booked right now.');
	assert.equal(closed.kind === 'failed' && closed.canRetry, false);
});

void test('a refused stay says why', () => {
	const cases = [
		['stay_too_short', 'a stay from that day needs at least 4 nights', 'That stay is too short.'],
		['no_check_in', 'guests cannot check in on that day', 'Those dates don’t work.'],
		['dates_closed', 'the host has closed those dates', 'Those dates don’t work.'],
		['own_place', 'this is your own place', 'This is your own place.']
	] as const;
	for (const [code, message, title] of cases) {
		const problem = checkoutProblem({ status: 422, code, message });
		assert.equal(problem.kind === 'failed' && problem.title, title);
		assert.equal(
			problem.kind === 'failed' && problem.body,
			`${message.charAt(0).toUpperCase()}${message.slice(1)}.`
		);
	}
	const off = checkoutProblem({ status: 422, code: 'host_checkout_off', message: 'x' });
	assert.equal(off.kind === 'failed' && off.title, 'The host’s checkout is off.');
});

void test('other failures show the server reason and retry only when it can help', () => {
	const busy = checkoutProblem({
		status: 502,
		code: '',
		message: 'we could not get the price, try again'
	});
	assert.equal(busy.kind, 'failed');
	assert.equal(busy.body, 'We could not get the price, try again.');
	assert.equal(busy.canRetry, true);

	const badDates = checkoutProblem({
		status: 400,
		code: '',
		message: 'starts_on must be a YYYY-MM-DD date'
	});
	assert.equal(badDates.kind === 'failed' && badDates.canRetry, false);
	assert.equal(badDates.kind === 'failed' && badDates.body, 'Starts_on must be a YYYY-MM-DD date.');

	const broken = checkoutProblem(failureDetails(new CheckoutQuoteInvalid()));
	assert.equal(broken.kind === 'failed' && broken.canRetry, false);

	const offline = checkoutProblem(failureDetails(new Error('fetch failed')));
	assert.equal(offline.kind === 'failed' && offline.title, 'No connection.');
	assert.equal(offline.kind === 'failed' && offline.canRetry, true);
});

void test('screening refusals ask for the same next step as booking requests', () => {
	const basics = checkoutProblem({ status: 403, code: 'steps_required', message: '' });
	assert.equal(basics.kind === 'failed' && basics.needsBasics, true);
	const id = checkoutProblem({ status: 403, code: 'verification_required', message: '' });
	assert.equal(id.kind === 'failed' && id.needsIdCheck, true);
	const refused = checkoutProblem({ status: 403, code: 'booking_refused', message: '' });
	assert.equal(refused.kind === 'failed' && refused.title, 'We can’t take this booking.');
	const signedOut = checkoutProblem({ status: 401, code: '', message: 'authentication required' });
	assert.equal(signedOut.kind === 'failed' && signedOut.needsSignIn, true);
});
