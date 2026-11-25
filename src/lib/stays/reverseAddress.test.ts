import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addressFromPhoton } from '#lib/stays/reverseAddress.ts';

const found = (properties: Record<string, string>) => ({ features: [{ properties }] });

void test('reads a full street address', () => {
	assert.deepEqual(
		addressFromPhoton(
			found({
				housenumber: '4128',
				street: 'East Cathedral Rock Drive',
				city: 'Phoenix',
				state: 'Arizona',
				postcode: '85044',
				countrycode: 'us'
			})
		),
		{
			line1: '4128 East Cathedral Rock Drive',
			line2: '',
			city: 'Phoenix',
			region: 'Arizona',
			postalCode: '85044',
			countryCode: 'US'
		}
	);
});

void test('a match on the road itself uses the road name', () => {
	const address = addressFromPhoton(found({ type: 'street', name: 'Main Street', city: 'Mesa' }));
	assert.equal(address?.line1, 'Main Street');
});

void test('a nearby business name is never used as the street', () => {
	const address = addressFromPhoton(found({ type: 'house', name: 'Corner Cafe', city: 'Mesa' }));
	assert.equal(address?.line1, '');
});

void test('an answer with no street and no city counts as not found', () => {
	assert.equal(addressFromPhoton(found({ countrycode: 'us' })), null);
	assert.equal(addressFromPhoton({ features: [] }), null);
	assert.equal(addressFromPhoton('oops'), null);
});
