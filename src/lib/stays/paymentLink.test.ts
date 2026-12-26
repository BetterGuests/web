import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	needsPaymentLink,
	parseBookingLink,
	parseListingLink,
	pastedLink,
	savedLinkNote
} from './paymentLink.ts';

const saved = (url: string, automatic = false, fills_dates = false) =>
	parseListingLink({ url, automatic, fills_dates });

void test('a guest only ever gets a secure link, with the site it opens', () => {
	const link = parseBookingLink({
		url: 'https://www.stay.example.com/p?in=2027-03-05',
		fills_dates: true,
		total_cents: 50000,
		currency: 'USD'
	});
	assert.deepEqual(link, {
		url: 'https://www.stay.example.com/p?in=2027-03-05',
		site: 'stay.example.com',
		fillsDates: true,
		totalCents: 50000,
		currency: 'USD'
	});
	for (const url of ['', 'javascript:alert(1)', 'http://stay.example.com', 'nope']) {
		assert.equal(parseBookingLink({ url }), null, url);
	}
});

void test('a pasted link must be a full https address', () => {
	assert.equal(pastedLink(' https://stay.example.com/p '), 'https://stay.example.com/p');
	for (const text of ['', 'stay.example.com', 'http://stay.example.com', 'https://localhost/p']) {
		assert.equal(pastedLink(text), null, text);
	}
});

void test('a place needs a link unless its system makes one or the server has no links yet', () => {
	assert.equal(needsPaymentLink(saved(''), ' '), true);
	assert.equal(needsPaymentLink(saved(''), 'https://stay.example.com'), false);
	assert.equal(needsPaymentLink(saved('', true), ''), false);
	assert.equal(needsPaymentLink(null, ''), false);
});

void test('the note says whether dates carry over', () => {
	assert.equal(savedLinkNote(saved('')), '');
	assert.match(savedLinkNote(saved('https://a.example.com', false, true)), /dates in this link/);
	assert.match(savedLinkNote(saved('https://a.example.com')), /no dates/);
});
