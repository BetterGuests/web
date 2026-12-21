import assert from 'node:assert/strict';
import { test } from 'node:test';
import { linkLabel, parsePmsLinks } from './pmsLinks.ts';

void test('linked systems are read from the server and junk is skipped', () => {
	const links = parsePmsLinks({
		connections: [
			{ provider: 'lodgify', connected_at: '2026-12-01T10:00:00Z', last_imported_at: null },
			{
				provider: 'hostaway',
				connected_at: '2026-11-02T10:00:00Z',
				last_imported_at: '2026-12-10T18:30:00Z'
			},
			{ provider: '', connected_at: '2026-12-01T10:00:00Z' },
			'lodgify',
			null
		]
	});
	assert.deepEqual(links, [
		{ provider: 'lodgify', connectedAt: '2026-12-01T10:00:00Z', lastImportedAt: null },
		{
			provider: 'hostaway',
			connectedAt: '2026-11-02T10:00:00Z',
			lastImportedAt: '2026-12-10T18:30:00Z'
		}
	]);
	assert.deepEqual(parsePmsLinks({}), []);
	assert.deepEqual(parsePmsLinks(null), []);
});

void test('the label says when places were last imported, or when the system was linked', () => {
	const linked = { provider: 'lodgify', connectedAt: '2026-12-01T10:00:00Z', lastImportedAt: null };
	assert.equal(linkLabel(linked, 'en-US', 'UTC'), 'Linked Dec 1, 2026');
	assert.equal(
		linkLabel({ ...linked, lastImportedAt: '2026-12-10T18:30:00Z' }, 'en-US', 'UTC'),
		'Last imported Dec 10, 2026'
	);
	assert.equal(linkLabel({ ...linked, connectedAt: 'not a date' }, 'en-US', 'UTC'), 'Linked');
});
