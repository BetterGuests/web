import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkEdit, editOf } from './listingEdit.ts';

const saved = {
	facts: { title: 'Lake cabin', description: 'A quiet cabin with a wide porch.' },
	nightlyCents: 12_000,
	minimumNights: 2
};

void test('an untouched listing has nothing to save', () => {
	assert.deepEqual(checkEdit(editOf(saved), saved), { ok: true, changes: {} });
});

void test('only what the host changed is saved', () => {
	const edit = { ...editOf(saved), title: ' Pine cabin ', price: '150' };
	assert.deepEqual(checkEdit(edit, saved), {
		ok: true,
		changes: {
			words: { title: 'Pine cabin', description: saved.facts.description },
			nightlyCents: 15_000
		}
	});
});

void test('each field that cannot be saved says why', () => {
	const checked = checkEdit({ title: 'Abc', description: 'Short', price: '', nights: '0' }, saved);
	assert.ok(!checked.ok);
	assert.deepEqual(Object.keys(checked.problems), ['title', 'description', 'price', 'nights']);
});

void test('a draft with no price yet can still be edited', () => {
	const draft = { ...saved, nightlyCents: 0 };
	assert.deepEqual(checkEdit({ ...editOf(draft), nights: '3' }, draft), {
		ok: true,
		changes: { minimumNights: 3 }
	});
});
