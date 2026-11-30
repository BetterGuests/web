import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PMS_PROVIDERS } from '../content/pmsProviders.ts';
import { holdPmsPass, takePmsPass } from './pmsHandoff.ts';

void test('a held sign in pass is handed over only once', () => {
	const [provider] = PMS_PROVIDERS;
	assert.ok(provider);
	holdPmsPass({ provider, pass: 'pass' });
	assert.deepEqual(takePmsPass(), { provider, pass: 'pass' });
	assert.equal(takePmsPass(), null);
});
