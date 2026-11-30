import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guestsFromText, whenFromText } from './searchText.ts';

const TODAY = new Date(2026, 10, 30);
const day = (date: Date | null | undefined) =>
	date ? [date.getFullYear(), date.getMonth(), date.getDate()] : null;

void test('a date range comes back with its start and end', () => {
	const when = whenFromText('Dec 4 – Dec 7', TODAY);
	assert.deepEqual(day(when.start), [2026, 11, 4]);
	assert.deepEqual(day(when.end), [2026, 11, 7]);
	assert.equal(when.flex, 'exact');
});

void test('today stays in this year', () => {
	assert.deepEqual(day(whenFromText('Nov 30', TODAY).start), [2026, 10, 30]);
});

void test('a month already past belongs to next year', () => {
	assert.deepEqual(day(whenFromText('Mar 2', TODAY).start), [2027, 2, 2]);
});

void test('a range over new year ends in the following year', () => {
	const when = whenFromText('Dec 30 – Jan 2', TODAY);
	assert.deepEqual(day(when.start), [2026, 11, 30]);
	assert.deepEqual(day(when.end), [2027, 0, 2]);
});

void test('flexible days are kept', () => {
	assert.equal(whenFromText('Dec 4 – Dec 7 (± 2)', TODAY).flex, '2');
});

void test('a flexible stay keeps its length and months', () => {
	const when = whenFromText('A week in Jan, Mar', TODAY);
	assert.equal(when.dateMode, 'flex');
	assert.equal(when.stayLength, 'week');
	assert.deepEqual(when.anyMonths, [0, 2]);
});

void test('unreadable dates leave the search empty', () => {
	for (const text of ['', 'soon', 'Feb 31', 'A fortnight']) {
		const when = whenFromText(text, TODAY);
		assert.equal(when.start, null, text);
		assert.equal(when.dateMode, 'dates', text);
	}
});

void test('guest text comes back as counts', () => {
	assert.deepEqual(guestsFromText('3 guests, 1 infant, 2 pets'), {
		adults: 3,
		children: 0,
		infants: 1,
		pets: 2
	});
});

void test('unreadable guests count as nobody', () => {
	assert.deepEqual(guestsFromText('lots'), { adults: 0, children: 0, infants: 0, pets: 0 });
});
