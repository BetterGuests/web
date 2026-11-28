import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addressLines, mapsLink } from './address.ts';

const address = {
	line1: '100 Ocean Ave',
	line2: '',
	city: 'Santa Monica',
	region: 'CA',
	postalCode: '90401',
	countryCode: 'US'
};

void test('missing parts leave no empty lines or stray commas', () => {
	assert.deepEqual(addressLines(address), ['100 Ocean Ave', 'Santa Monica, CA 90401']);
	assert.deepEqual(addressLines({ ...address, line2: 'Unit 4', region: '', postalCode: '' }), [
		'100 Ocean Ave',
		'Unit 4',
		'Santa Monica'
	]);
});

void test('the maps link escapes the whole address', () => {
	const link = mapsLink({ ...address, line2: '#4 & rear' });
	assert.ok(link.startsWith('https://www.google.com/maps/search/?api=1&query='));
	assert.ok(link.includes('%234%20%26%20rear'));
});
