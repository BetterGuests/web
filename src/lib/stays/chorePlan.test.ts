import assert from 'node:assert/strict';
import test from 'node:test';
import {
	amountCents,
	newChore,
	offeredGroups,
	planProblem,
	totalCents,
	type ChoreGroup
} from './chorePlan.ts';

const group = (amount: string, ...labels: string[]): ChoreGroup => ({
	key: 'kitchen',
	label: 'Kitchen',
	amount,
	chores: labels.map((label) => ({ ...newChore(), label }))
});

void test('cash back is read as whole cents and a blank means none', () => {
	assert.equal(amountCents('$1,250.50'), 125050);
	assert.equal(amountCents(''), 0);
	assert.equal(amountCents('-5'), null);
	assert.equal(amountCents('10000.01'), null);
});

void test('a group with no money or no chores adds nothing to the total', () => {
	assert.equal(totalCents([group('40', 'Sweep'), group('0', 'Mop'), group('25')]), 4000);
});

void test('money without a chore and a blank chore are both refused', () => {
	assert.match(planProblem([group('25')]), /add a chore/);
	assert.match(planProblem([group('25', '  ')]), /name every chore/);
	assert.equal(planProblem([group('0'), group('25', 'Sweep')]), '');
});

void test('with a cleaning fee every group with chores counts and one chore is required', () => {
	assert.equal(offeredGroups([group('0', 'Mop'), group('25')], 6000).length, 1);
	assert.match(planProblem([group('25')], 6000), /at least one chore/);
	assert.equal(planProblem([group('25'), group('0', 'Mop')], 6000), '');
});
