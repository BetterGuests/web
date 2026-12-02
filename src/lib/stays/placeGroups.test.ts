import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupByPlace } from './placeGroups.ts';

const stay = (id: string, location: string, publishedAt: string) => ({ id, location, publishedAt });

const tennessee = (count: number) =>
	Array.from({ length: count }, (_, index) =>
		stay(`tn${index}`, 'Knoxville, TN', `2026-11-0${index + 1}`)
	);

void test('opens with the newest stays under Just listed', () => {
	const groups = groupByPlace([...tennessee(5), stay('co', 'Denver, Colorado', '2026-12-01')]);
	assert.equal(groups[0]?.name, 'Just listed');
	assert.equal(groups.at(0)?.items.at(0)?.id, 'co');
});

void test('gives a state its own row once it has enough stays', () => {
	const groups = groupByPlace(tennessee(4));
	assert.deepEqual(
		groups.map((group) => group.title),
		['Just listed', 'Stays in Tennessee']
	);
});

void test('folds small states into one closing row', () => {
	const groups = groupByPlace([
		...tennessee(4),
		stay('co', 'Denver, Colorado', '2026-12-01'),
		stay('ok', 'Tulsa, OK', '2026-11-20')
	]);
	const last = groups.at(-1);
	assert.equal(last?.title, 'More places to stay');
	assert.deepEqual(
		last.items.map((item) => item.id),
		['co', 'ok']
	);
});

void test('puts the fullest state first', () => {
	const colorado = Array.from({ length: 6 }, (_, index) =>
		stay(`co${index}`, 'Denver, CO', `2026-11-1${index}`)
	);
	const groups = groupByPlace([...tennessee(4), ...colorado]);
	assert.deepEqual(
		groups.map((group) => group.name),
		['Just listed', 'Colorado', 'Tennessee']
	);
});

void test('shows one row when no state is big enough', () => {
	const groups = groupByPlace(tennessee(2));
	assert.deepEqual(
		groups.map((group) => group.title),
		['Just listed']
	);
	assert.equal(groups[0]?.items.length, 2);
});

void test('has no rows without stays', () => {
	assert.deepEqual(groupByPlace([]), []);
});
