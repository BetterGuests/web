import assert from 'node:assert/strict';
import { test } from 'node:test';
import { categoryFor } from '../stays/nearbyCategories.ts';
import { NEARBY_SHORTCUTS } from './nearbyShortcuts.ts';

void test('every shortcut searches a server category rather than place names', () => {
	assert.deepEqual(
		NEARBY_SHORTCUTS.map(({ label }) => categoryFor(label)?.id),
		['beaches', 'food', 'groceries', 'shopping', 'transit', 'attractions']
	);
});
