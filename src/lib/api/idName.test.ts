import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fullIdName } from './idName.ts';

void test('joins every part of the ID name in order', () => {
	assert.equal(
		fullIdName({ first: 'John', middle: 'Michael', last: 'Smith', suffix: 'Jr' }),
		'John Michael Smith Jr'
	);
});

void test('a missing middle name and suffix leave no extra spaces', () => {
	assert.equal(fullIdName({ first: 'John', last: 'Smith' }), 'John Smith');
});

void test('a single legal name is shown alone', () => {
	assert.equal(fullIdName({ last: 'Sukarno' }), 'Sukarno');
});

void test('no saved name reads as undefined', () => {
	assert.equal(fullIdName({}), undefined);
});
