import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ageFromParts, digitsOnly, isDayEntryComplete, isMonthEntryComplete } from './age.ts';

const TODAY = new Date(2026, 10, 24);

void test('digitsOnly strips everything that is not an ASCII digit', () => {
	assert.equal(digitsOnly('1a2/ 3-'), '123');
	assert.equal(digitsOnly(''), '');
	assert.equal(digitsOnly('٣'), '');
});

void test('a month is complete after two digits or one digit from 2 to 9', () => {
	const expectations: Record<string, boolean> = {
		'': false,
		'0': false,
		'1': false,
		'2': true,
		'9': true,
		'12': true,
		'13': true
	};
	for (const [value, expected] of Object.entries(expectations)) {
		assert.equal(isMonthEntryComplete(value), expected, `month "${value}"`);
	}
});

void test('a day is complete after two digits or one digit from 4 to 9', () => {
	const expectations: Record<string, boolean> = {
		'': false,
		'0': false,
		'3': false,
		'4': true,
		'9': true,
		'31': true
	};
	for (const [value, expected] of Object.entries(expectations)) {
		assert.equal(isDayEntryComplete(value), expected, `day "${value}"`);
	}
});

void test('impossible dates are rejected', () => {
	const impossible = [
		{ month: '2', day: '30', year: '2000' },
		{ month: '13', day: '1', year: '2000' },
		{ month: '0', day: '1', year: '2000' },
		{ month: '1', day: '0', year: '2000' },
		{ month: '', day: '', year: '' },
		{ month: '1', day: '1', year: '1800' },
		{ month: '1', day: '1', year: '2999' }
	];
	for (const parts of impossible) {
		assert.deepEqual(
			ageFromParts(parts, TODAY),
			{ ok: false, reason: 'invalid' },
			JSON.stringify(parts)
		);
	}
});

void test('someone turns 18 on their birthday, not the day after', () => {
	const onBirthday = ageFromParts({ month: '11', day: '24', year: '2008' }, TODAY);
	const dayBefore = ageFromParts({ month: '11', day: '25', year: '2008' }, TODAY);
	assert.deepEqual(onBirthday, { ok: true, age: 18 });
	assert.deepEqual(dayBefore, { ok: true, age: 17 });
});

void test('age is exact across leap years', () => {
	assert.deepEqual(ageFromParts({ month: '2', day: '29', year: '2000' }, TODAY), {
		ok: true,
		age: 26
	});
	assert.deepEqual(ageFromParts({ month: '3', day: '1', year: '2008' }, new Date(2026, 2, 1)), {
		ok: true,
		age: 18
	});
	assert.deepEqual(ageFromParts({ month: '3', day: '1', year: '2008' }, new Date(2026, 1, 28)), {
		ok: true,
		age: 17
	});
});
