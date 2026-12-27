import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CheckoutQuote, CheckoutQuoteFetcher } from '../api/checkoutQuoteParsing.ts';
import { hostCheckoutFetcher } from './hostCheckoutPrice.ts';
import { NO_RULES, parseStayRules } from './stayRules.ts';

const stay = { startsOn: '2027-01-10', endsOn: '2027-01-12' };
const guests = { adults: 2, children: 0, infants: 0, pets: 0 };
const day = (date: string) => ({
	date,
	night: 'open',
	minimum_nights: 2,
	arrivals: true,
	departures: true,
	price_cents: 20000
});
const rules = parseStayRules({
	connected: true,
	currency: 'USD',
	days: ['2027-01-10', '2027-01-11', '2027-01-12'].map(day)
});

const answering =
	(name: string): CheckoutQuoteFetcher =>
	() =>
		Promise.resolve<CheckoutQuote>({
			quoteId: name,
			bookingUrl: '',
			currency: 'USD',
			lines: [],
			totalCents: 1
		});
const failing =
	(status: number, code = ''): CheckoutQuoteFetcher =>
	() =>
		Promise.reject(Object.assign(new Error('no'), { status, code }));
const view = { reserve: false };

void test('hospitable’s own price is shown, also where the host has their own link', async () => {
	const steps = { rules: () => Promise.resolve(rules), priced: answering('hospitable') };
	const direct = hostCheckoutFetcher(steps);
	const linked = hostCheckoutFetcher({ ...steps, ownPage: answering('own') });
	assert.equal((await direct('a', stay, guests, view)).quoteId, 'hospitable');
	assert.equal((await linked('a', stay, guests, view)).quoteId, 'hospitable');
	assert.equal((await linked('a', stay, guests, { reserve: true })).quoteId, 'own');
	assert.equal((await direct('a', stay, guests, { reserve: true })).quoteId, 'hospitable');
});

void test('a stay the host does not allow is refused before asking for a price', async () => {
	let asked = 0;
	const fetcher = hostCheckoutFetcher({
		rules: () => Promise.resolve(rules),
		priced: (...input) => {
			asked += 1;
			return answering('hospitable')(...input);
		}
	});
	await assert.rejects(fetcher('a', { ...stay, endsOn: '2027-01-11' }, guests, view), {
		code: 'stay_too_short'
	});
	assert.equal(asked, 0);
});

void test('signed out guests and hosts without write access still see the nightly price', async () => {
	const at = (priced: CheckoutQuoteFetcher, ownPage?: CheckoutQuoteFetcher) =>
		hostCheckoutFetcher({ rules: () => Promise.resolve(rules), priced, ownPage })(
			'a',
			stay,
			guests,
			view
		);
	for (const shown of [
		await at(failing(401)),
		await at(failing(422, 'host_checkout_off'), answering('own'))
	]) {
		assert.equal(shown.totalCents, 40000);
		assert.equal(shown.estimate, true);
	}
	await assert.rejects(at(failing(422, 'host_checkout_off')), { status: 422 });
	await assert.rejects(at(failing(409), answering('own')), { status: 409 });
});

void test('places not connected to Hospitable keep the price they had', async () => {
	const fetcher = hostCheckoutFetcher({
		rules: () => Promise.resolve(NO_RULES),
		priced: failing(404),
		ownPage: answering('own')
	});
	assert.equal((await fetcher('a', stay, guests, view)).quoteId, 'own');
});
