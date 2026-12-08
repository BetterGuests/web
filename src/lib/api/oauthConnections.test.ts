import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lastUsedLabel, parseConnections } from './oauthConnectionsParsing.ts';

void test('keeps well-formed connections and drops broken rows', () => {
	const apps = parseConnections({
		connections: [
			{
				client_id: 'bgc_1',
				name: 'ChatGPT',
				last_used_at: '2026-12-05T10:00:00Z',
				expires_at: '2027-01-04T10:00:00Z'
			},
			{ name: 'No id' },
			'nonsense',
			{ client_id: 'bgc_2', name: 'Claude', last_used_at: null, expires_at: '2027-01-04T10:00:00Z' }
		]
	});
	assert.deepEqual(
		apps.map((app) => app.clientId),
		['bgc_1', 'bgc_2']
	);
	assert.equal(apps[1]?.lastUsedAt, null);
});

void test('an empty or malformed response is an empty list', () => {
	assert.deepEqual(parseConnections(null), []);
	assert.deepEqual(parseConnections({}), []);
});

void test('labels last use', () => {
	const base = { clientId: 'x', name: 'x', expiresAt: '' };
	assert.equal(lastUsedLabel({ ...base, lastUsedAt: null }), 'Not used yet');
	assert.equal(lastUsedLabel({ ...base, lastUsedAt: '2026-12-05T12:00:00Z' }), 'Last used Dec 5');
});
