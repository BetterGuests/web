import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXAMPLE_JOINS, exampleJoinAt, exampleJoinMessage } from './exampleJoins.ts';

void test('every made up join says it is an example', () => {
	for (const join of EXAMPLE_JOINS) {
		assert.ok(exampleJoinMessage(join).startsWith('Example: '), join.city);
	}
});

void test('the loop starts over and each beam leaves from the join before it', () => {
	assert.equal(exampleJoinAt(0).from, EXAMPLE_JOINS.at(-1));
	assert.equal(exampleJoinAt(EXAMPLE_JOINS.length).join, EXAMPLE_JOINS[0]);
	assert.equal(exampleJoinAt(3).from, exampleJoinAt(2).join);
});
