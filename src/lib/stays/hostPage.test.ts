import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bookingLinkNote, hostPageQuote, openedHostPage } from './hostPage.ts';
import { onHostPage, parseQuote } from './quote.ts';

const quote = parseQuote({
	nights: [{ price_cents: 20000 }, { price_cents: 25000 }],
	stay_cents: 45000,
	total_cents: 45000,
	currency: 'USD',
	booking_link: true
});

void test('a place with a booking link is reserved on the host’s page', () => {
	assert.equal(onHostPage(quote), true);
	assert.equal(onHostPage(parseQuote({ direct_checkout: true })), true);
	assert.equal(onHostPage(parseQuote({ pays_here: true })), false);
	assert.equal(onHostPage(null), false);
});

void test('the price shown before the host’s page is an estimate of the nights', () => {
	const shown = hostPageQuote(quote);
	assert.deepEqual(shown.lines, [{ kind: 'stay', label: '2 nights', amountCents: 45000 }]);
	assert.equal(shown.estimate, true);
});

void test('the guest is told to pick dates again only when the link could not carry them', () => {
	const shown = hostPageQuote(quote);
	const url = 'https://book.example.com/12?in=2027-01-10&out=2027-01-13';
	const filled = openedHostPage(shown, { booking_url: url, fills_dates: true });
	assert.equal(filled.bookingUrl, url);
	assert.equal(filled.pickDatesAgain, false);
	const bare = openedHostPage(shown, { booking_url: 'https://book.example.com/12' });
	assert.equal(bare.pickDatesAgain, true);
});

void test('only a secure page is ever opened', () => {
	for (const booking_url of ['', 'javascript:alert(1)', 'http://book.example.com', 'nope']) {
		assert.throws(() => openedHostPage(hostPageQuote(quote), { booking_url }));
	}
});

void test('the host sees whether dates carry over', () => {
	assert.match(bookingLinkNote('', false), /Hospitable/);
	assert.match(bookingLinkNote('https://a.example.com', true), /dates in this link/);
	assert.match(bookingLinkNote('https://a.example.com', false), /no dates/);
});
