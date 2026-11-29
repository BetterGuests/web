import assert from 'node:assert/strict';
import { test } from 'node:test';
import { providerRecord } from './providerRecord.ts';

void test('each ID check links to the dashboard of the provider that ran it', () => {
	assert.deepEqual(providerRecord('vs_1'), {
		name: 'Stripe',
		href: 'https://dashboard.stripe.com/identity/verification-sessions/vs_1'
	});
	assert.deepEqual(providerRecord('inq_1'), {
		name: 'Persona',
		href: 'https://app.withpersona.com/dashboard/inquiries/inq_1'
	});
});
