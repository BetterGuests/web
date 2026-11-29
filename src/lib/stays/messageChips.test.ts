import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FILL_INS, MAX_AUTO_MESSAGE_BODY } from './autoMessages.ts';
import {
	EditHistory,
	deletionNeedsControl,
	fitsLimit,
	markFor,
	moveRange,
	replaceRange,
	segmentsOf,
	toBody,
	toChipText,
	toReadableText,
	widenDeletion
} from './messageChips.ts';

const guest = markFor('{guest_name}');
const code = markFor('{entry_code}');

void test('a saved message loads as one character per detail and saves unchanged', () => {
	const body = `Hi {guest_name},\n\n${FILL_INS.map(({ token }) => token).join(' ')}{entry_code}`;
	const text = toChipText(body);
	assert.equal(text.startsWith(`Hi ${guest},`), true);
	assert.equal(text.includes('{'), false);
	assert.equal(toBody(text), body);
});

void test('brackets that are not a known detail stay as written', () => {
	assert.equal(
		toBody(toChipText('Use {the blue key} {guest_name')),
		'Use {the blue key} {guest_name'
	);
	assert.equal(segmentsOf(toChipText('{nope}')).length, 1);
});

void test('hidden characters in pasted text cannot create or break a detail', () => {
	assert.equal(toChipText(`a${code}b\u200Bc\r\nd`), 'abc\nd');
});

void test('copied text names details in plain words', () => {
	assert.equal(toReadableText(`Hi ${guest}, code ${code}`), 'Hi Guest name, code Entry code');
});

void test('inserting a detail replaces the selection and leaves the caret after it', () => {
	assert.deepEqual(replaceRange('Code: here', 6, 10, code), {
		text: `Code: ${code}`,
		anchor: 7,
		focus: 7
	});
});

void test('a dragged detail moves forwards and backwards without being copied', () => {
	assert.equal(moveRange(`${guest}abc`, 0, 1, 3).text, `ab${guest}c`);
	assert.equal(moveRange(`abc${guest}`, 3, 4, 1).text, `a${guest}bc`);
	assert.equal(moveRange(`a${guest}b`, 1, 2, 2).text, `a${guest}b`);
});

void test('the limit counts the saved brackets, and an over-long message can still shrink', () => {
	const full = 'a'.repeat(MAX_AUTO_MESSAGE_BODY - 5);
	assert.equal(fitsLimit(full, full + guest, MAX_AUTO_MESSAGE_BODY), false);
	const over = 'a'.repeat(MAX_AUTO_MESSAGE_BODY + 5);
	assert.equal(fitsLimit(over, over.slice(1), MAX_AUTO_MESSAGE_BODY), true);
});

void test('deleting next to a detail or a line break is handled by the editor', () => {
	assert.equal(deletionNeedsControl(`ab${guest}cd`, 2, 3), true);
	assert.equal(deletionNeedsControl(`ab${guest}cd`, 3, 4), true);
	assert.equal(deletionNeedsControl('ab\ncd', 3, 4), true);
	assert.equal(deletionNeedsControl('a', 0, 1), true);
	assert.equal(deletionNeedsControl('abcdef', 2, 3), false);
});

void test('backspace removes a whole emoji, not half of it', () => {
	assert.deepEqual(widenDeletion('a👍🏽', 5, 'backward'), { start: 1, end: 5 });
	assert.deepEqual(widenDeletion(`a${guest}`, 1, 'forward'), { start: 1, end: 2 });
	assert.deepEqual(widenDeletion('a', 0, 'backward'), { start: 0, end: 0 });
});

void test('undo takes back a run of typing at once and redo restores it', () => {
	const at = (text: string) => ({ text, anchor: text.length, focus: text.length });
	const history = new EditHistory(at(''));
	history.record(at(guest));
	history.record(at(`${guest}h`), { typing: true });
	history.record(at(`${guest}hi`), { typing: true });
	assert.equal(history.undo()?.text, guest);
	assert.equal(history.undo()?.text, '');
	assert.equal(history.undo(), undefined);
	assert.equal(history.redo()?.text, guest);
	history.record(at(`${guest}!`));
	assert.equal(history.redo(), undefined);
});
