import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	EMPTY_LIVE_CARD,
	afterFieldChange,
	brandName,
	expiryText,
	numberGroups,
	numberLook,
	readyToPay
} from './liveCard.ts';

void test('the brand appears as Stripe recognises it', () => {
	const card = afterFieldChange(EMPTY_LIVE_CARD, 'number', {
		empty: false,
		complete: false,
		brand: 'amex'
	});
	assert.equal(brandName(card.brand), 'AMEX');
	assert.deepEqual(numberGroups(card.brand), [4, 6, 5]);
	assert.equal(numberLook(card), 'typing');
});

void test('ready only when every Stripe field is complete and a name is typed', () => {
	let card = EMPTY_LIVE_CARD;
	for (const field of ['number', 'expiry', 'cvc'] as const) {
		card = afterFieldChange(card, field, { empty: false, complete: true, brand: 'visa' });
	}
	assert.equal(readyToPay(card), false);
	assert.equal(readyToPay({ ...card, name: 'Konner Harris' }), true);
	assert.equal(expiryText(card), '••/••');
});

void test('the card state never holds card digits', () => {
	assert.deepEqual(Object.keys(EMPTY_LIVE_CARD).sort(), [
		'brand',
		'cvc',
		'expiry',
		'focus',
		'name',
		'number'
	]);
	assert.deepEqual(Object.keys(EMPTY_LIVE_CARD.number).sort(), ['complete', 'empty']);
});
