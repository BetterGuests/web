import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COUNTRIES, DEFAULT_COUNTRY, countryFlag, findCountry } from '#lib/auth/countries.ts';
import { normalizePhone } from '#lib/auth/phone.ts';

void test('a 10 digit US number gets +1', () => {
	assert.equal(normalizePhone('(555) 123-4567', 'US'), '+15551234567');
});

void test('an 11 digit US number starting with 1 is not double prefixed', () => {
	assert.equal(normalizePhone('1 555 123 4567', 'US'), '+15551234567');
});

void test('US numbers with the wrong length are rejected', () => {
	assert.equal(normalizePhone('555 123', 'US'), null);
	assert.equal(normalizePhone('555 123 45678', 'US'), null);
});

void test('the country defaults to the US', () => {
	assert.equal(DEFAULT_COUNTRY, 'US');
	assert.equal(normalizePhone('5551234567'), '+15551234567');
});

void test('Canada shares the +1 plan', () => {
	assert.equal(normalizePhone('416 555 0199', 'CA'), '+14165550199');
});

void test('a UK number drops the trunk zero and adds +44', () => {
	assert.equal(normalizePhone('07911 123456', 'GB'), '+447911123456');
	assert.equal(normalizePhone('7911 123456', 'GB'), '+447911123456');
});

void test('a Mexico number keeps its digits and adds +52', () => {
	assert.equal(normalizePhone('55 1234 5678', 'MX'), '+525512345678');
});

void test('a number typed with a plus ignores the selected country', () => {
	assert.equal(normalizePhone('+44 7911 123456', 'US'), '+447911123456');
	assert.equal(normalizePhone('+1 555 123 4567', 'GB'), '+15551234567');
});

void test('too short or too long international numbers are rejected', () => {
	assert.equal(normalizePhone('+123', 'US'), null);
	assert.equal(normalizePhone('+1234567890123456', 'US'), null);
	assert.equal(normalizePhone('123', 'GB'), null);
});

void test('an unknown country falls back to the US plan', () => {
	assert.equal(normalizePhone('5551234567', 'ZZ'), '+15551234567');
	assert.equal(findCountry('ZZ').code, 'US');
});

void test('letters and empty input are rejected', () => {
	assert.equal(normalizePhone('', 'US'), null);
	assert.equal(normalizePhone('call me', 'US'), null);
});

void test('country list starts with the US and has unique codes', () => {
	assert.equal(COUNTRIES[0].code, 'US');
	assert.equal(new Set(COUNTRIES.map((country) => country.code)).size, COUNTRIES.length);
});

void test('flags are built from the country code', () => {
	assert.equal(countryFlag('US'), '🇺🇸');
	assert.equal(countryFlag('GB'), '🇬🇧');
});
