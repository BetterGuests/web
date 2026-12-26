import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyFor, copyNote, isCopying, parsePhotoCopies, shortCopyNote } from './photoCopies.ts';

const copying = { listingId: 'a', total: 20, saved: 8, done: false };
const complete = { listingId: 'b', total: 20, saved: 20, done: true };
const partial = { listingId: 'c', total: 20, saved: 3, done: true };

void test('the server reply is read, and an empty one means nothing is copying', () => {
	const raw = { photos: [{ listing_id: 'a', total: 20, saved: 8, done: false }] };
	assert.deepEqual(parsePhotoCopies(raw), [copying]);
	assert.deepEqual(parsePhotoCopies({}), []);
	assert.equal(isCopying([]), false);
});

void test('copying is over only when every place is done', () => {
	assert.equal(isCopying([complete, copying]), true);
	assert.equal(isCopying([complete, partial]), false);
	assert.equal(copyFor([complete, partial], 'c'), partial);
});

void test('the note counts up, and says so when some photos did not make it', () => {
	assert.equal(copyNote(copying), 'Copying photos, 8 of 20');
	assert.equal(copyNote(complete), '20 photos copied');
	assert.equal(copyNote(partial), '3 of 20 photos copied');
	assert.equal(copyNote({ ...complete, done: false }), 'Photos copied, finishing up');
	assert.equal(shortCopyNote(copying), 'Photos 8 of 20');
	assert.equal(shortCopyNote({ ...complete, done: false }), 'Finishing up');
});
